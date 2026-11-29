const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));
app.get('/api/status', (req, res) => {
    res.json({
        message: 'HR Management API работает!'
    });
});

app.get('/api/employees', (req, res) => {
    try {
        const { search, department, position } = req.query;

        let sql = `
            SELECT
                employees.*,
                departments.name AS department,
                positions.name AS position
            FROM employees
            JOIN departments ON employees.department_id = departments.id
            JOIN positions ON employees.position_id = positions.id
            WHERE 1 = 1
        `;

        const params = [];

        if (search) {
            sql += ' AND employees.full_name LIKE ?';
            params.push(`%${search}%`);
        }

        if (department) {
            sql += ' AND employees.department_id = ?';
            params.push(department);
        }

        if (position) {
            sql += ' AND employees.position_id = ?';
            params.push(position);
        }

        sql += ' ORDER BY employees.id DESC';

        const employees = db.prepare(sql).all(...params);

        res.json(employees);
    } catch (error) {
        res.status(500).json({ error: 'Ошибка получения сотрудников' });
    }
});

app.get('/api/departments', (req, res) => {
    res.json(db.prepare('SELECT * FROM departments').all());
});
app.get('/api/positions', (req, res) => {
    res.json(db.prepare('SELECT * FROM positions').all());
});

app.post('/api/employees', (req, res) => {
    try {
        const {
            full_name,
            birth_date,
            passport,
            phone,
            email,
            address,
            department_id,
            position_id,
            salary,
            hire_date
        } = req.body;

        if (
            !full_name || !birth_date || !passport ||
            !phone || !address || !department_id ||
            !position_id || !salary || !hire_date
        ) {
            return res.status(400).json({
                error: 'Заполните все обязательные поля'
            });
        }

        const result = db.prepare(`
            INSERT INTO employees (
                full_name, birth_date, passport, phone,
                email, address, department_id,
                position_id, salary, hire_date
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            full_name,
            birth_date,
            passport,
            phone,
            email || null,
            address,
            department_id,
            position_id,
            salary,
            hire_date
        );

        res.status(201).json({
            message: 'Сотрудник успешно добавлен',
            id: result.lastInsertRowid
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Ошибка добавления сотрудника'
        });
    }
});
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Сервер запущен: http://localhost:${PORT}`);
});