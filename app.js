
const table = document.getElementById('employeesTable');
const modal = document.getElementById('employeeModal');
const form = document.getElementById('employeeForm');

let editingEmployeeId = null;
async function loadEmployees() {
    try {
        const search = document.getElementById('search').value.trim();
        const department = document.getElementById('departmentFilter').value;
        const position = document.getElementById('positionFilter').value;

        const params = new URLSearchParams();

        if (search) params.append('search', search);
        if (department) params.append('department', department);
        if (position) params.append('position', position);

        const response = await fetch(`/api/employees?${params}`);

        if (!response.ok) {
            throw new Error('Не удалось загрузить сотрудников');
        }

        const employees = await response.json();

        if (employees.length === 0) {
            table.innerHTML = `
                <tr>
                    <td colspan="6">Сотрудники не найдены</td>
                </tr>
            `;
            return;
        }

        table.innerHTML = employees.map(employee => `
            <tr>
                <td>${employee.full_name}</td>
                <td>${employee.department}</td>
                <td>${employee.position}</td>
                <td>${Number(employee.salary).toLocaleString('ru-RU')} ₽</td>
                <td>
                    ${employee.is_dismissed ? 'Уволен' : 'Работает'}
                </td>
                <td>
                    ${employee.is_dismissed
                        ? '—'
                        : `
                            <button onclick="editEmployee(${employee.id})">
                                Редактировать
                            </button>
                            <button onclick="dismissEmployee(${employee.id})">
                                Уволить
                            </button>
                        `
                    }
                </td>
            </tr>
        `).join('');

    } catch (error) {
        console.error('Ошибка загрузки:', error);
        table.innerHTML = `
            <tr>
                <td colspan="6">Ошибка загрузки сотрудников</td>
            </tr>
        `;
    }
}

async function loadOptions() {
    try {
        const departmentsResponse = await fetch('/api/departments');
        const positionsResponse = await fetch('/api/positions');

        if (!departmentsResponse.ok || !positionsResponse.ok) {
            throw new Error('Не удалось загрузить справочники');
        }

        const departments = await departmentsResponse.json();
        const positions = await positionsResponse.json();

        document.getElementById('departmentFilter').innerHTML =
            '<option value="">Все отделы</option>' +
            departments.map(d =>
                `<option value="${d.id}">${d.name}</option>`
            ).join('');

        document.getElementById('positionFilter').innerHTML =
            '<option value="">Все должности</option>' +
            positions.map(p =>
                `<option value="${p.id}">${p.name}</option>`
            ).join('');

        document.getElementById('departmentSelect').innerHTML =
            '<option value="">Выберите отдел</option>' +
            departments.map(d =>
                `<option value="${d.id}">${d.name}</option>`
            ).join('');

        document.getElementById('positionSelect').innerHTML =
            '<option value="">Выберите должность</option>' +
            positions.map(p =>
                `<option value="${p.id}">${p.name}</option>`
            ).join('');

    } catch (error) {
        console.error('Ошибка загрузки справочников:', error);
        alert('Не удалось загрузить отделы и должности');
    }
}

document.getElementById('addEmployee').addEventListener('click', () => {
    editingEmployeeId = null;
    form.reset();
    modal.style.display = 'block';
});

document.getElementById('closeModal').addEventListener('click', () => {
    modal.style.display = 'none';
    form.reset();
    editingEmployeeId = null;
});

async function editEmployee(id) {
    try {
        const response = await fetch(`/api/employees/${id}`);

        if (!response.ok) {
            throw new Error('Не удалось получить данные сотрудника');
        }

        const employee = await response.json();

        if (employee.is_dismissed) {
            alert('Нельзя редактировать уволенного сотрудника');
            return;
        }

        editingEmployeeId = id;

        document.getElementById('full_name').value = employee.full_name;
        document.getElementById('birth_date').value = employee.birth_date;
        document.getElementById('passport').value = employee.passport;
        document.getElementById('phone').value = employee.phone;
        document.getElementById('email').value = employee.email || '';
        document.getElementById('address').value = employee.address;
        document.getElementById('departmentSelect').value = employee.department_id;
        document.getElementById('positionSelect').value = employee.position_id;
        document.getElementById('salary').value = employee.salary;
        document.getElementById('hire_date').value = employee.hire_date;

        modal.style.display = 'block';

    } catch (error) {
        console.error(error);
        alert('Ошибка при открытии сотрудника');
    }
}

async function dismissEmployee(id) {
    try {

        const response = await fetch(`/api/employees/${id}/dismiss`, {
            method: 'PUT'
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.error || 'Ошибка увольнения');
            return;
        }

        alert('Сотрудник успешно уволен!');

        await loadEmployees();

    } catch (error) {
        console.error('Ошибка увольнения:', error);
        alert('Не удалось выполнить увольнение');
    }
}
form.addEventListener('submit', async (event) => {
    event.preventDefault();

    try {
        const phoneDigits = document.getElementById('phone').value.replace(/\D/g, '');
        const passportDigits = document.getElementById('passport').value.replace(/\D/g, '');

        if (phoneDigits.length !== 11) {
            alert('Введите полный номер телефона');
            return;
        }

        if (passportDigits.length !== 10) {
            alert('Введите серию и номер паспорта полностью');
            return;
        }

        const birthDate = document.getElementById('birth_date').value;
        const hireDate = document.getElementById('hire_date').value;

        const today = new Date();
        const todayString = [
            today.getFullYear(),
            String(today.getMonth() + 1).padStart(2, '0'),
            String(today.getDate()).padStart(2, '0')
        ].join('-');

        if (birthDate > todayString) {
            alert('Дата рождения не может быть в будущем');
            return;
        }

        if (hireDate < birthDate) {
            alert('Дата найма не может быть раньше даты рождения');
            return;
        }

        if (hireDate > todayString) {
            alert('Дата найма не может быть в будущем');
            return;
        }

        const data = Object.fromEntries(new FormData(form));

        data.department_id = Number(data.department_id);
        data.position_id = Number(data.position_id);
        data.salary = Number(data.salary);

        if (data.salary <= 0 || !Number.isFinite(data.salary)) {
            alert('Зарплата должна быть больше нуля');
            return;
        }

        const isEditing = editingEmployeeId !== null;

        const url = isEditing
            ? `/api/employees/${editingEmployeeId}`
            : '/api/employees';

        const response = await fetch(url, {
            method: isEditing ? 'PUT' : 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.error || 'Ошибка сохранения');
            return;
        }

        alert(isEditing
            ? 'Данные сотрудника обновлены!'
            : 'Сотрудник добавлен!'
        );

        editingEmployeeId = null;
        form.reset();
        modal.style.display = 'none';

        await loadEmployees();

    } catch (error) {
        console.error('Ошибка сохранения:', error);
        alert('Не удалось сохранить сотрудника');
    }
});
document.getElementById('search').addEventListener('input', loadEmployees);

document.getElementById('departmentFilter').addEventListener('change', loadEmployees);

document.getElementById('positionFilter').addEventListener('change', loadEmployees);
const phoneInput = document.getElementById('phone');

phoneInput.addEventListener('input', () => {
    let digits = phoneInput.value.replace(/\D/g, '');

    if (digits.startsWith('8')) {
        digits = '7' + digits.slice(1);
    }

    if (!digits.startsWith('7')) {
        digits = '7' + digits;
    }

    digits = digits.slice(0, 11);

    let formatted = '+7';

    if (digits.length > 1) {
        formatted += ' (' + digits.slice(1, 4);
    }

    if (digits.length >= 4) {
        formatted += ') ' + digits.slice(4, 7);
    }

    if (digits.length >= 7) {
        formatted += '-' + digits.slice(7, 9);
    }

    if (digits.length >= 9) {
        formatted += '-' + digits.slice(9, 11);
    }

    phoneInput.value = formatted;
});
const passportInput = document.getElementById('passport');

passportInput.addEventListener('input', () => {
    let digits = passportInput.value.replace(/\D/g, '');

    digits = digits.slice(0, 10);

    if (digits.length > 4) {
        digits = digits.slice(0, 4) + ' ' + digits.slice(4);
    }

    passportInput.value = digits;
});
async function initializePage() {
    await loadOptions();
    await loadEmployees();
}

initializePage();
