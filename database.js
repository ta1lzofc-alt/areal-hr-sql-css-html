const Database = require('better-sqlite3');
const db = new Database('hr.db');
db.exec(`
    CREATE TABLE IF NOT EXISTS departments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS positions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS employees (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        full_name TEXT NOT NULL,
        birth_date TEXT NOT NULL,
        passport TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT,
        address TEXT NOT NULL,
        department_id INTEGER NOT NULL,
        position_id INTEGER NOT NULL,
        salary REAL NOT NULL,
        hire_date TEXT NOT NULL,
        is_dismissed INTEGER NOT NULL DEFAULT 0,
        dismissal_date TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (department_id) REFERENCES departments(id),
        FOREIGN KEY (position_id) REFERENCES positions(id)
    );
`);

const departments = ['IT', 'HR', 'Бухгалтерия', 'Маркетинг'];
const addDepartment = db.prepare(
    'INSERT OR IGNORE INTO departments (name) VALUES (?)'
);
departments.forEach(name => addDepartment.run(name));
const positions = [
    'Разработчик',
    'Менеджер',
    'Бухгалтер',
    'Дизайнер'
];
const addPosition = db.prepare(
    'INSERT OR IGNORE INTO positions (name) VALUES (?)'
);

positions.forEach(name => addPosition.run(name));
console.log('База данных успешно создана!');
module.exports = db;