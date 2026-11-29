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

app.get('/api/employees/:id', (req, res) => {
    try {
        const employee = db.prepare(`
            SELECT
                employees.*,
                departments.name AS department,
                positions.name AS position
            FROM employees
            JOIN departments ON employees.department_id = departments.id
            JOIN positions ON employees.position_id = positions.id
            WHERE employees.id = ?
        `).get(req.params.id);

        if (!employee) {
            return res.status(404).json({
                error: 'Сотрудник не найден'
            });
        }

        res.json(employee);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Ошибка получения сотрудника'
        });
    }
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

        if (department) {
            sql += ' AND employees.department_id = ?';
            params.push(department);
        }

        if (position) {
            sql += ' AND employees.position_id = ?';
            params.push(position);
        }

        sql += ' ORDER BY employees.id DESC';

        let employees = db.prepare(sql).all(...params);

        if (search) {
            const normalizedSearch = search.toLocaleLowerCase('ru-RU');

            employees = employees.filter(employee =>
                employee.full_name
                    .toLocaleLowerCase('ru-RU')
                    .includes(normalizedSearch)
            );
        }

        res.json(employees);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Ошибка получения сотрудников'
        });
    }
});
app.put('/api/employees/:id', (req, res) => {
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

        const employee = db.prepare(
            'SELECT * FROM employees WHERE id = ?'
        ).get(req.params.id);

        if (!employee) {
            return res.status(404).json({
                error: 'Сотрудник не найден'
            });
        }

        if (employee.is_dismissed) {
            return res.status(403).json({
                error: 'Нельзя редактировать уволенного сотрудника'
            });
        }

        db.prepare(`
            UPDATE employees SET
                full_name = ?,
                birth_date = ?,
                passport = ?,
                phone = ?,
                email = ?,
                address = ?,
                department_id = ?,
                position_id = ?,
                salary = ?,
                hire_date = ?
            WHERE id = ?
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
            hire_date,
            req.params.id
        );

        res.json({ message: 'Данные сотрудника обновлены' });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Ошибка обновления сотрудника'
        });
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

app.put('/api/employees/:id/dismiss', (req, res) => {
    const employee = db.prepare(
        'SELECT * FROM employees WHERE id = ?'
    ).get(req.params.id);

    if (!employee) {
        return res.status(404).json({
            error: 'Сотрудник не найден'
        });
    }

    if (employee.is_dismissed) {
        return res.status(400).json({
            error: 'Сотрудник уже уволен'
        });
    }

    db.prepare(`
        UPDATE employees
        SET is_dismissed = 1,
            dismissal_date = ?
        WHERE id = ?
    `).run(new Date().toISOString().slice(0, 10), req.params.id);

    res.json({
        message: 'Сотрудник уволен'
    });
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Сервер запущен: http://localhost:${PORT}`);
});