const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'gacha.db');
let rawDb = null;
let inTransaction = false;

function saveDb() {
  if (!inTransaction && rawDb) {
    try {
      const data = rawDb.export();
      fs.writeFileSync(DB_PATH, Buffer.from(data));
    } catch (e) {}
  }
}

function flatArgs(args) {
  // Flatten single array argument: .get([a, b]) or spread args: .get(a, b)
  if (args.length === 1 && Array.isArray(args[0])) return args[0];
  return Array.from(args);
}

// better-sqlite3 compatible wrapper around sql.js
const db = {
  prepare(sql) {
    return {
      get(...args) {
        const stmt = rawDb.prepare(sql);
        const params = flatArgs(args);
        if (params.length > 0) stmt.bind(params);
        let row = null;
        if (stmt.step()) row = stmt.getAsObject();
        stmt.free();
        return row;
      },
      all(...args) {
        const stmt = rawDb.prepare(sql);
        const params = flatArgs(args);
        if (params.length > 0) stmt.bind(params);
        const rows = [];
        while (stmt.step()) rows.push(stmt.getAsObject());
        stmt.free();
        return rows;
      },
      run(...args) {
        const stmt = rawDb.prepare(sql);
        const params = flatArgs(args);
        if (params.length > 0) stmt.bind(params);
        stmt.step();
        stmt.free();
        const idStmt = rawDb.prepare('SELECT last_insert_rowid() as id');
        idStmt.step();
        const idRow = idStmt.getAsObject();
        idStmt.free();
        saveDb();
        return { lastInsertRowid: idRow.id };
      },
    };
  },

  exec(sql) {
    rawDb.exec(sql);
    saveDb();
  },

  pragma(str) {
    try { rawDb.run(`PRAGMA ${str}`); } catch (e) {}
  },

  transaction(fn) {
    return (...args) => {
      rawDb.run('BEGIN TRANSACTION');
      inTransaction = true;
      try {
        const result = fn(...args);
        rawDb.run('COMMIT');
        inTransaction = false;
        saveDb();
        return result;
      } catch (e) {
        try { rawDb.run('ROLLBACK'); } catch (_) {}
        inTransaction = false;
        throw e;
      }
    };
  },
};

async function initializeDatabase() {
  const SQL = await initSqlJs({
    locateFile: () => require.resolve('sql.js/dist/sql-wasm.wasm'),
  });

  if (fs.existsSync(DB_PATH)) {
    const buf = fs.readFileSync(DB_PATH);
    rawDb = new SQL.Database(buf);
  } else {
    rawDb = new SQL.Database();
  }

  try { rawDb.run('PRAGMA foreign_keys = ON'); } catch (e) {}

  createTables();
  seedData();
  console.log('🗄  Database ready');
}

function createTables() {
  rawDb.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      gems INTEGER DEFAULT 3000,
      crystals INTEGER DEFAULT 1000,
      total_pulls INTEGER DEFAULT 0,
      collection_power INTEGER DEFAULT 0,
      player_rank TEXT DEFAULT 'Novice',
      level INTEGER DEFAULT 1,
      experience INTEGER DEFAULT 0,
      avatar_card_id INTEGER DEFAULT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_login DATETIME DEFAULT CURRENT_TIMESTAMP,
      login_streak INTEGER DEFAULT 0,
      total_login_days INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      name_jp TEXT NOT NULL,
      rarity TEXT NOT NULL,
      element TEXT NOT NULL,
      card_type TEXT NOT NULL,
      power INTEGER NOT NULL,
      attack INTEGER DEFAULT 0,
      defense INTEGER DEFAULT 0,
      magic INTEGER DEFAULT 0,
      description TEXT,
      lore TEXT,
      skill_name TEXT,
      skill_desc TEXT,
      banner_exclusive INTEGER DEFAULT 0,
      image_color TEXT DEFAULT '#6b46c1'
    );

    CREATE TABLE IF NOT EXISTS banners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      name_jp TEXT NOT NULL,
      description TEXT,
      banner_type TEXT DEFAULT 'standard',
      start_date DATETIME,
      end_date DATETIME,
      is_active INTEGER DEFAULT 1,
      cost_single INTEGER DEFAULT 160,
      cost_ten INTEGER DEFAULT 1500,
      currency_type TEXT DEFAULT 'gems',
      pity_soft INTEGER DEFAULT 75,
      pity_hard INTEGER DEFAULT 90,
      guaranteed_pull INTEGER DEFAULT 10,
      bg_color TEXT DEFAULT 'from-purple-900 to-indigo-900',
      image_color TEXT DEFAULT '#7c3aed'
    );

    CREATE TABLE IF NOT EXISTS banner_rate_ups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      banner_id INTEGER NOT NULL,
      card_id INTEGER NOT NULL,
      rate_multiplier REAL DEFAULT 2.0,
      is_featured INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS user_cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      card_id INTEGER NOT NULL,
      count INTEGER DEFAULT 1,
      is_favorite INTEGER DEFAULT 0,
      obtained_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, card_id)
    );

    CREATE TABLE IF NOT EXISTS user_pity (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      banner_id INTEGER NOT NULL,
      pity_count INTEGER DEFAULT 0,
      guaranteed_count INTEGER DEFAULT 0,
      last_ssr_pull INTEGER DEFAULT 0,
      UNIQUE(user_id, banner_id)
    );

    CREATE TABLE IF NOT EXISTS gacha_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      banner_id INTEGER NOT NULL,
      card_id INTEGER NOT NULL,
      pull_type TEXT DEFAULT 'single',
      pull_position INTEGER DEFAULT 1,
      pity_triggered INTEGER DEFAULT 0,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      name_jp TEXT NOT NULL,
      description TEXT,
      icon TEXT DEFAULT '🏆',
      requirement_type TEXT NOT NULL,
      requirement_value INTEGER NOT NULL,
      reward_gems INTEGER DEFAULT 0,
      reward_crystals INTEGER DEFAULT 0,
      reward_title TEXT DEFAULT NULL,
      rarity TEXT DEFAULT 'bronze'
    );

    CREATE TABLE IF NOT EXISTS user_achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      achievement_id INTEGER NOT NULL,
      completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, achievement_id)
    );

    CREATE TABLE IF NOT EXISTS shop_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      name_jp TEXT NOT NULL,
      description TEXT,
      item_type TEXT NOT NULL,
      amount INTEGER NOT NULL,
      price_usd REAL NOT NULL,
      bonus_amount INTEGER DEFAULT 0,
      is_featured INTEGER DEFAULT 0,
      is_limited INTEGER DEFAULT 0,
      limit_per_user INTEGER DEFAULT 0,
      icon TEXT DEFAULT '💎'
    );

    CREATE TABLE IF NOT EXISTS daily_missions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      mission_type TEXT NOT NULL,
      requirement_value INTEGER NOT NULL,
      reward_gems INTEGER DEFAULT 0,
      reward_crystals INTEGER DEFAULT 0,
      reward_exp INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS user_daily_missions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      mission_id INTEGER NOT NULL,
      current_value INTEGER DEFAULT 0,
      completed INTEGER DEFAULT 0,
      completed_at DATETIME,
      date TEXT NOT NULL,
      UNIQUE(user_id, mission_id, date)
    );

    CREATE TABLE IF NOT EXISTS login_rewards (
      day INTEGER PRIMARY KEY,
      reward_type TEXT NOT NULL,
      amount INTEGER NOT NULL,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS user_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      amount INTEGER NOT NULL,
      currency TEXT NOT NULL,
      description TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  saveDb();
}

function seedData() {
  const cardCount = db.prepare('SELECT COUNT(*) as count FROM cards').get();
  if (cardCount && cardCount.count > 0) return;

  const insertCard = db.prepare(`
    INSERT INTO cards (name, name_jp, rarity, element, card_type, power, attack, defense, magic, description, lore, skill_name, skill_desc, image_color)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const cards = [
    // UR Cards
    ['Celestial Dragon Emperor','天龍皇帝','UR','Light','Dragon',9500,4200,3100,2200,'The supreme ruler of all dragons','Born from the light of a thousand suns, this dragon commands the very heavens.','天照の咆哮','Deals 300% damage to all enemies and heals the party for 15% of damage dealt.','#f59e0b'],
    ['Shadow Phantom Queen','影幻の女王','UR','Dark','Mage',9200,2800,2500,4000,'Ruler of the shadow realm','She was once mortal until she made a pact with the void itself.','無限虚空','Inflicts Darkness on all enemies for 3 turns and reduces their defense by 50%.','#7c3aed'],
    ['Sakura Storm Goddess','桜嵐の女神','UR','Wind','Warrior',9000,3800,3500,1700,'Goddess born from ancient cherry blossoms','Each petal she summons carries the souls of fallen warriors.','千本桜嵐','Summons a storm of cherry blossom petals dealing 250% damage and stunning enemies.','#ec4899'],
    ['Eternal Ice Sovereign','永久氷の君主','UR','Water','Defender',8800,2200,5000,1600,'Frozen guardian of the arctic throne','His touch can freeze time itself, trapping enemies in eternal winter.','絶対零度','Freezes all enemies for 2 turns and creates an ice barrier absorbing 40% damage.','#06b6d4'],
    ['Thunder God Reborn','雷神転生','UR','Thunder','Fighter',9300,4500,2800,2000,'The reincarnation of the ancient thunder deity','Lightning was his birth cry; thunder, his war song.','神雷一閃','Deals 350% lightning damage to a single target and chains to 3 additional enemies.','#fbbf24'],
    // SSR Cards
    ['Phoenix Flame Knight','鳳凰炎の騎士','SSR','Fire','Knight',7500,3200,3000,1300,'Knight reborn in phoenix flames','He died seven times. Seven times he rose stronger.','不死鳥の炎','Deals 200% fire damage and resurrects with 30% HP once per battle.','#ef4444'],
    ['Moon Dancer Priestess','月舞の巫女','SSR','Light','Healer',7200,1500,2800,3000,'Sacred priestess of the lunar temple','Her dances call down moonlight that heals all wounds.','満月の祈り','Heals all party members for 40% HP and removes all debuffs.','#a78bfa'],
    ['Void Walker Assassin','虚空の刺客','SSR','Dark','Rogue',7800,3800,2000,2100,'Assassin who walks between dimensions','Her blades exist in two worlds simultaneously, making them impossible to block.','影斬り','Ignores defense and deals 220% damage with 30% chance of instant kill.','#1f2937'],
    ['Sea Serpent Admiral','海蛇提督','SSR','Water','Captain',7100,3000,3200,900,'Admiral commanding a fleet of sea creatures','The oceans bow to his command; storms obey his orders.','海嵐の号令','Deals 180% water damage to all enemies and reduces their speed by 30%.','#0891b2'],
    ['Forest Ancient Spirit','古森の精霊','SSR','Earth','Shaman',7300,2100,3500,1800,'Ancient spirit guardian of primeval forests','As old as the first tree, as patient as stone.','根の力','Summons nature spirits dealing 160% damage and regenerating party HP for 3 turns.','#16a34a'],
    ['Crimson Blade Samurai','紅刃の侍','SSR','Fire','Samurai',7600,4000,2500,1100,'Elite samurai of the crimson order','His blade has never known defeat; his code has never known compromise.','居合抜き','Deals 260% damage with 50% critical chance and ignores 30% of enemy defense.','#dc2626'],
    ['Crystal Mage Sage','水晶の賢者','SSR','Light','Mage',7400,1800,2200,3500,'Ancient sage who mastered crystal magic','He spent 300 years perfecting a single spell.','水晶の嵐','Deals 200% magic damage to all enemies and reduces their magic defense.','#818cf8'],
    // SR Cards
    ['Iron Fortress Paladin','鉄壁の聖騎士','SR','Light','Paladin',5200,1800,3200,1200,'Holy paladin of the iron fortress','Faith is his armor; justice, his sword.','聖盾','Reduces incoming damage by 40% for 3 turns.','#6366f1'],
    ['Wind Blade Ranger','風刃の弓手','SR','Wind','Archer',5500,2800,1800,900,'Swift ranger riding the wind currents','Her arrows always find their mark, guided by the wind.','疾風射','Fires 3 rapid arrows each dealing 90% damage with high critical rate.','#34d399'],
    ['Dark Rune Witch','暗黒ルーンの魔女','SR','Dark','Witch',5300,1200,1800,2800,'Witch who carves dark runes into reality','Her runes rewrite the laws of the universe.','ルーン爆発','Explodes a rune dealing 180% damage to a single target.','#9333ea'],
    ['Stone Golem Guardian','石像の守護者','SR','Earth','Golem',5100,2200,3500,400,'Animated stone guardian of ancient ruins','Made from the stones of a fallen kingdom, it protects what remains.','大岩投げ','Throws a boulder dealing 150% damage and stunning the target.','#78716c'],
    ['Thunder Fox Ninja','雷狐の忍者','SR','Thunder','Ninja',5600,2900,1600,1200,'Nine-tailed fox ninja of the thunder clan','She moves like lightning; strikes like thunder.','雷狐変化','Creates 3 clones that each attack for 80% damage.','#eab308'],
    ['Frost Archer Huntress','氷矢の狩人','SR','Water','Hunter',5400,2600,2000,800,'Legendary huntress of the frozen tundra','Her arrows freeze the very air they pass through.','氷結矢','Fires an arrow that freezes the target and deals 160% damage.','#7dd3fc'],
    ['Flame Tamer Beastmaster','炎を操る獣使い','SR','Fire','Tamer',5000,2300,2100,600,'Master tamer who controls fire beasts','He earned his scars taming a dragon; he wears them proudly.','炎獣召喚','Summons a fire beast dealing 140% damage to all enemies.','#f97316'],
    // R Cards
    ['Rookie Swordsman','新米剣士','R','Wind','Fighter',2800,1400,1200,200,'A promising young swordsman','Every legend starts somewhere. His story begins today.','基本斬り','Deals 120% physical damage to a single enemy.','#10b981'],
    ['Apprentice Mage','見習い魔法使い','R','Light','Mage',2600,600,900,1500,'An eager magic student','She studies day and night, dreaming of becoming a great mage.','ファイアボール','Launches a fireball dealing 130% magic damage.','#f59e0b'],
    ['Village Healer','村の癒し手','R','Light','Healer',2400,400,1100,1000,'Kind healer from a small village','She heals everyone without asking for payment.','回復の光','Restores 25% HP to a single ally.','#86efac'],
    ['Daring Pirate','大胆な海賊','R','Water','Rogue',2900,1500,900,500,'A bold pirate seeking treasure','He sails not for gold, but for glory.','海賊の一撃','Deals 130% damage and has 20% chance to steal an item.','#38bdf8'],
    ['Forest Scout','森の斥候','R','Earth','Ranger',2700,1300,1100,300,'Agile scout of the forest paths','She knows every tree by name, every path by heart.','偵察の矢','Deals 110% damage and reveals enemy weaknesses.','#4ade80'],
    ['Iron Hammer Smith','鉄槌の鍛冶師','R','Earth','Fighter',2500,1600,1400,100,'A blacksmith who fights with his tools','The best weapon is one you forged yourself.','鉄槌打ち','Deals 140% physical damage and reduces enemy attack.','#a8a29e'],
    // N Cards
    ['Town Guard','町の衛兵','N','Wind','Fighter',1000,500,450,50,'A dedicated town guard','He protects his town with pride.','守備','Reduces incoming damage by 10% for 1 turn.','#6b7280'],
    ['Magic Student','魔法学生','N','Light','Mage',900,200,300,500,'A first-year magic student','Full of potential, short on experience.','魔法の矢','Deals 100% magic damage to one enemy.','#93c5fd'],
    ['Wandering Monk','旅の僧侶','N','Light','Monk',950,350,400,300,'A wandering monk seeking enlightenment','His fists are his prayers.','拳打','Deals 110% physical damage.','#fcd34d'],
    ['Stable Hand','馬丁','N','Earth','Support',800,300,400,100,'A reliable stable worker','Not everyone is a hero, but everyone has a role.','サポート','Increases an ally\'s speed for 2 turns.','#d4d4d4'],
    ['Harbor Fisher','港の漁師','N','Water','Rogue',850,380,350,120,'An experienced harbor fisherman','He knows the sea better than most sailors.','釣り針','Deals 105% damage and slows enemy.','#bae6fd'],
  ];

  const insertAllCards = db.transaction(() => {
    for (const card of cards) insertCard.run(...card);
  });
  insertAllCards();

  const insertBanner = db.prepare(`
    INSERT INTO banners (name, name_jp, description, banner_type, is_active, cost_single, cost_ten, currency_type, bg_color, image_color)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertRateUp = db.prepare(`
    INSERT INTO banner_rate_ups (banner_id, card_id, rate_multiplier, is_featured) VALUES (?, ?, ?, ?)
  `);

  const insertBanners = db.transaction(() => {
    const b1 = insertBanner.run('Heavenly Dragons','天龍降臨','Celestial Dragon Emperor rate-up! 50% bonus chance!','limited',1,160,1500,'gems','from-amber-900 to-orange-900','#f59e0b');
    insertRateUp.run(b1.lastInsertRowid, 1, 3.0, 1);

    const b2 = insertBanner.run('Shadow Realm','影の領域','Shadow Phantom Queen & Void Walker Assassin rate-up!','limited',1,160,1500,'gems','from-purple-950 to-slate-900','#7c3aed');
    insertRateUp.run(b2.lastInsertRowid, 2, 3.0, 1);
    insertRateUp.run(b2.lastInsertRowid, 8, 2.0, 1);

    insertBanner.run('Sakura Festival','桜祭り','Standard banner with all cards available. Guaranteed SSR every 90 pulls!','standard',1,160,1500,'gems','from-pink-900 to-rose-900','#ec4899');
    insertBanner.run('Beginners Fortune','初心者の幸運','Special beginner banner! Use crystals to pull! Guaranteed SR or above!','beginner',1,50,400,'crystals','from-emerald-900 to-teal-900','#10b981');
  });
  insertBanners();

  const insertAchievement = db.prepare(`
    INSERT INTO achievements (name, name_jp, description, icon, requirement_type, requirement_value, reward_gems, reward_crystals, reward_title, rarity)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const achievements = [
    ['First Pull','初引き','Perform your first gacha pull','🎴','total_pulls',1,50,0,'Beginner','bronze'],
    ['Lucky Ten','ラッキーテン','Perform 10 gacha pulls','🎰','total_pulls',10,100,0,null,'bronze'],
    ['Collector','コレクター','Perform 100 total pulls','📦','total_pulls',100,300,0,'Collector','silver'],
    ['Whale','クジラ','Perform 1000 total pulls','🐋','total_pulls',1000,1000,0,'The Whale','gold'],
    ['First SSR','初SSR','Obtain your first SSR card','⭐','ssr_count',1,200,0,'Lucky One','silver'],
    ['SSR Hunter','SSRハンター','Obtain 10 SSR or higher cards','💫','ssr_count',10,500,0,'SSR Hunter','gold'],
    ['First UR','初UR','Obtain your first UR card','🌟','ur_count',1,500,0,'Chosen One','gold'],
    ['UR Master','URマスター','Obtain 5 UR cards','✨','ur_count',5,2000,0,'UR Master','legendary'],
    ['Card Hoarder','カード蒐集家','Collect 50 unique cards','🗂️','unique_cards',50,400,0,'Archivist','silver'],
    ['Complete Collector','完全蒐集家','Collect 100 unique cards','📚','unique_cards',100,1500,0,'Grand Collector','legendary'],
    ['Daily Devotion','毎日の誓い','Log in 7 days in a row','📅','login_streak',7,200,100,'Devoted','bronze'],
    ['Monthly Devotion','月の誓い','Log in 30 days in a row','🗓️','login_streak',30,1000,500,'Dedicated','gold'],
    ['First Mission','初ミッション','Complete your first daily mission','📋','missions_complete',1,30,0,null,'bronze'],
    ['Mission Master','ミッションマスター','Complete 100 daily missions','🏅','missions_complete',100,500,0,'Mission Master','gold'],
  ];
  const insertAllAch = db.transaction(() => {
    for (const a of achievements) insertAchievement.run(...a);
  });
  insertAllAch();

  const insertShop = db.prepare(`
    INSERT INTO shop_items (name, name_jp, description, item_type, amount, price_usd, bonus_amount, is_featured, icon)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const shopItems = [
    ['Small Gem Pack','小宝石パック','60 Gems to spend on gacha pulls','gems',60,0.99,0,0,'💎'],
    ['Medium Gem Pack','中宝石パック','330 Gems with 10% bonus!','gems',300,4.99,30,0,'💎'],
    ['Large Gem Pack','大宝石パック','660 Gems with 20% bonus!','gems',600,9.99,60,1,'💎'],
    ['Mega Gem Pack','メガ宝石パック','1800 Gems with 50% bonus!','gems',1800,24.99,600,0,'💎'],
    ['Supreme Gem Pack','最強宝石パック','6000 Gems DOUBLE BONUS!','gems',6000,49.99,2000,1,'💎'],
    ['Crystal Bundle','水晶バンドル','500 Free Crystals!','crystals',500,0.99,0,0,'🔮'],
    ['Mega Crystal','メガ水晶','2000 Crystals + 200 bonus!','crystals',2000,4.99,200,0,'🔮'],
    ['Single Ticket','単引きチケット','One free standard pull ticket','ticket_single',1,1.99,0,0,'🎫'],
    ['Ten Pull Ticket','十連チケット','One 10x pull ticket (save 5%)','ticket_ten',1,17.99,0,1,'🎟️'],
    ['SSR Ticket','SSR確定チケット','Guaranteed SSR or higher pull!','ticket_ssr',1,9.99,0,1,'⭐'],
    ['Monthly Pass','マンスリーパス','30 days: 60 gems/day + 300 bonus crystals!','monthly_pass',30,9.99,0,1,'👑'],
  ];
  const insertAllShop = db.transaction(() => {
    for (const s of shopItems) insertShop.run(...s);
  });
  insertAllShop();

  const insertMission = db.prepare(`
    INSERT INTO daily_missions (name, description, mission_type, requirement_value, reward_gems, reward_crystals, reward_exp)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const missions = [
    ['Daily Login','Log in today','login',1,10,20,50],
    ['Single Pull','Perform 1 gacha pull','pull',1,5,10,30],
    ['Ten Pulls','Perform 10 gacha pulls','pull',10,20,30,100],
    ['View Collection','View your card collection','view_collection',1,5,0,20],
    ['Visit Shop','Visit the gem shop','visit_shop',1,5,0,20],
    ['Check Leaderboard','Check the leaderboard rankings','view_leaderboard',1,5,0,20],
    ['Complete 3 Missions','Complete any 3 daily missions','missions_complete',3,30,50,150],
  ];
  const insertAllMissions = db.transaction(() => {
    for (const m of missions) insertMission.run(...m);
  });
  insertAllMissions();

  const insertLoginReward = db.prepare(`INSERT INTO login_rewards (day, reward_type, amount, description) VALUES (?, ?, ?, ?)`);
  const loginRewards = [
    [1,'crystals',50,'50 Crystals'],[2,'gems',20,'20 Gems'],[3,'crystals',100,'100 Crystals'],
    [4,'gems',30,'30 Gems'],[5,'crystals',150,'150 Crystals'],[6,'gems',50,'50 Gems'],
    [7,'ticket_single',1,'1 Pull Ticket'],[8,'crystals',100,'100 Crystals'],[9,'gems',40,'40 Gems'],
    [10,'crystals',200,'200 Crystals'],[11,'gems',60,'60 Gems'],[12,'crystals',250,'250 Crystals'],
    [13,'gems',80,'80 Gems'],[14,'ticket_ten',1,'10x Pull Ticket!'],
    [15,'crystals',300,'300 Crystals'],[20,'gems',200,'200 Gems'],
    [25,'ticket_ssr',1,'SSR Guaranteed Ticket!'],[30,'gems',500,'500 Gems!'],
  ];
  const insertAllRewards = db.transaction(() => {
    for (const r of loginRewards) insertLoginReward.run(...r);
  });
  insertAllRewards();

  console.log('🌱 Seed data loaded');
}

module.exports = { db, initializeDatabase };
