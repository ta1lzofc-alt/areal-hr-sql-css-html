const table = document.getElementById('employeesTable');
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
                <td>${employee.salary.toLocaleString('ru-RU')} ₽</td>
                <td>
                    ${employee.is_dismissed ? 'Уволен' : 'Работает'}
                </td>
                <td>
                    ${employee.is_dismissed
                        ? '—'
                        : `<button onclick="editEmployee(${employee.id})">
                            Редактировать
                        </button>`
                    }
                </td>
            </tr>
        `).join('');

    } catch (error) {
        console.error(error);
    }
}
loadEmployees();

const modal = document.getElementById('employeeModal');
const form = document.getElementById('employeeForm');

document.getElementById('addEmployee').addEventListener('click', () => {
    editingEmployeeId = null;
    form.reset();
    document.getElementById('employeeModal').style.display = 'block';
});

document.getElementById('closeModal').addEventListener('click', () => {
    modal.style.display = 'none';
    form.reset();
});

async function loadOptions() {
    const departments = await fetch('/api/departments').then(r => r.json());
    const positions = await fetch('/api/positions').then(r => r.json());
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
        departments.map(d => `<option value="${d.id}">${d.name}</option>`).join('');

    document.getElementById('positionSelect').innerHTML =
        '<option value="">Выберите должность</option>' +
        positions.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
}
loadOptions();

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const data = Object.fromEntries(new FormData(form));

    data.department_id = Number(data.department_id);
    data.position_id = Number(data.position_id);
    data.salary = Number(data.salary);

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
});
document.getElementById('search').addEventListener('input', () => {
    loadEmployees();
});
document.getElementById('departmentFilter').addEventListener('change', () => {
    loadEmployees();
});
document.getElementById('positionFilter').addEventListener('change', () => {
    loadEmployees();
});
async function editEmployee(id) {
    editingEmployeeId = id;
    const response = await fetch(`/api/employees/${id}`);
    const employee = await response.json();

    if (employee.is_dismissed) {
        alert('Нельзя редактировать уволенного сотрудника');
        return;
    }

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

    document.getElementById('employeeModal').style.display = 'block';
}