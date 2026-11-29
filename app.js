const table = document.getElementById('employeesTable');
async function loadEmployees() {
    try {
        const response = await fetch('/api/employees');
        const employees = await response.json();

        if (employees.length === 0) {
            table.innerHTML = `
                <tr>
                    <td colspan="6">Сотрудников пока нет</td>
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
                    ${employee.is_dismissed
                        ? 'Уволен'
                        : 'Работает'}
                </td>
                <td>—</td>
            </tr>
        `).join('');

    } catch (error) {
        table.innerHTML = `
            <tr>
                <td colspan="6">Ошибка загрузки данных</td>
            </tr>
        `;
        console.error(error);
    }
}
loadEmployees();