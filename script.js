   // Your web app's Firebase configuration
        const firebaseConfig = {
            apiKey: "AIzaSyACyfKGcTdPq_jYI2MJFAUGdDMO4Pg5Sco",
            authDomain: "gastos-home-fc153.firebaseapp.com",
            projectId: "gastos-home-fc153",
            storageBucket: "gastos-home-fc153.firebasestorage.app",
            messagingSenderId: "791161605540",
            appId: "1:791161605540:web:9cec2519b2378c0372c531"
        };

        // Initialize Firebase
        firebase.initializeApp(firebaseConfig);
        const db = firebase.firestore();
        
        // Habilitar persistencia offline
        db.enablePersistence({ synchronizeTabs: true })
            .catch((err) => {
                if (err.code == 'failed-precondition') console.log('Persistencia falló: Múltiples pestañas abiertas');
                else if (err.code == 'unimplemented') console.log('El navegador no soporta persistencia');
            });

        // Estado de la aplicación
        let transactions = [];
        let history = [];
        let onConfirmCallback = null;

        // Inicialización
        document.addEventListener('DOMContentLoaded', () => {
            displayCurrentMonth();

            // Escuchar cambios en tiempo real desde Firebase
            db.collection('transactions').onSnapshot((snapshot) => {
                transactions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                updateDashboard();
                renderLists();
            });

            db.collection('history').onSnapshot((snapshot) => {
                history = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                updateDashboard();
                renderLists();
            });

            document.getElementById('refreshBtn').addEventListener('click', () => {
                showNotification('Actualizando datos...');
                location.reload();
            });

            // Listeners para el modal de confirmación
            const confirmBtn = document.getElementById('confirmBtn');
            const cancelBtn = document.getElementById('cancelBtn');
            const confirmationModal = document.getElementById('confirmationModal');

            confirmBtn.addEventListener('click', () => {
                if (typeof onConfirmCallback === 'function') {
                    onConfirmCallback();
                }
                confirmationModal.classList.remove('active');
                onConfirmCallback = null;
            });

            cancelBtn.addEventListener('click', () => {
                confirmationModal.classList.remove('active');
                onConfirmCallback = null;
            });

            // Asegurar que los campos de cuotas se muestren si está seleccionado "Gasto"
            toggleInstallments();
        });

        // Mostrar mes y año actual
        function displayCurrentMonth() {
            const displayElement = document.getElementById('currentMonthDisplay');
            if (!displayElement) return;

            const now = new Date();
            // Usamos toLocaleString para obtener el nombre del mes en español
            const monthName = now.toLocaleString('es-ES', { month: 'long' });
            const year = now.getFullYear();

            displayElement.textContent = `${monthName} de ${year}`;
        }

        // Dropdown Menu Logic
        const menuBtn = document.getElementById('menuBtn');
        const dropdownMenu = document.getElementById('dropdownMenu');

        if (menuBtn && dropdownMenu) {
            menuBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                dropdownMenu.classList.toggle('hidden');
            });
        }

        // Close dropdown if clicked outside
        window.addEventListener('click', (e) => {
            const menuContainer = document.getElementById('menuContainer');
            // Si el menú desplegable está abierto y se hace clic fuera de él, se cierra
            if (menuContainer && !menuContainer.contains(e.target)) {
                if (dropdownMenu && !dropdownMenu.classList.contains('hidden')) {
                    dropdownMenu.classList.add('hidden');
                }
            }
        });

        // Calculator Logic
        const openCalculatorBtn = document.getElementById('openCalculatorBtn');
        const calculatorModal = document.getElementById('calculatorModal');
        const closeCalculatorBtn = document.getElementById('closeCalculatorBtn');

        if (openCalculatorBtn) {
            openCalculatorBtn.addEventListener('click', (e) => {
                e.preventDefault();
                if (calculatorModal) calculatorModal.classList.add('active');
                // Ocultar el menú desplegable
                if (dropdownMenu && !dropdownMenu.classList.contains('hidden')) {
                    dropdownMenu.classList.add('hidden');
                }
            });
        }

        if (closeCalculatorBtn) {
            closeCalculatorBtn.addEventListener('click', () => {
                if (calculatorModal) calculatorModal.classList.remove('active');
            });
        }

        // Close modal on background click
        if (calculatorModal) {
            calculatorModal.addEventListener('click', (e) => {
                if (e.target === calculatorModal) {
                    calculatorModal.classList.remove('active');
                }
            });
        }

        // The actual calculator functionality
        const calculator = document.querySelector('.calculator');

        const calculate = (n1, operator, n2) => {
            const firstNum = parseFloat(n1);
            const secondNum = parseFloat(n2);
            if (operator === 'add') return firstNum + secondNum;
            if (operator === 'subtract') return firstNum - secondNum;
            if (operator === 'multiply') return firstNum * secondNum;
            if (operator === 'divide') {
                if (secondNum === 0) return 'Error';
                return firstNum / secondNum;
            }
            return secondNum;
        };

        if (calculator) {
            const display = calculator.querySelector('.calculator-display');
            const keys = calculator.querySelector('.calculator-keys');

            keys.addEventListener('click', e => {
                if (!e.target.matches('button')) return;
        
                const key = e.target;
                const action = key.dataset.action;
                const keyContent = key.textContent;
                const displayedNum = display.value;
                const { firstValue, operator, isOperatorClicked } = calculator.dataset;
        
                if (displayedNum === 'Error' && action !== 'clear') {
                    return; // Only allow AC to clear an error
                }
        
                if (!action) { // Number
                    if (displayedNum === '0' || isOperatorClicked === 'true') {
                        display.value = keyContent;
                    } else {
                        display.value = displayedNum + keyContent;
                    }
                    calculator.dataset.isOperatorClicked = 'false';
                } else if (action === 'decimal') {
                    if (isOperatorClicked === 'true') {
                        display.value = '0.';
                    } else if (!displayedNum.includes('.')) {
                        display.value = displayedNum + '.';
                    }
                    calculator.dataset.isOperatorClicked = 'false';
                } else if (action === 'add' || action === 'subtract' || action === 'multiply' || action === 'divide') {
                    if (firstValue && operator && isOperatorClicked === 'false') {
                        const result = calculate(firstValue, operator, displayedNum);
                        display.value = result;
                        calculator.dataset.firstValue = result;
                    } else {
                        calculator.dataset.firstValue = displayedNum;
                    }
                    calculator.dataset.isOperatorClicked = 'true';
                    calculator.dataset.operator = action;
                } else if (action === 'calculate') {
                    if (firstValue && operator) {
                        const result = calculate(firstValue, operator, displayedNum);
                        display.value = result;
                        calculator.dataset.firstValue = result;
                        calculator.dataset.isOperatorClicked = 'true';
                        delete calculator.dataset.operator;
                    }
                } else if (action === 'clear') {
                    display.value = '0';
                    delete calculator.dataset.firstValue;
                    delete calculator.dataset.operator;
                    delete calculator.dataset.isOperatorClicked;
                } else if (action === 'sign') {
                    display.value = parseFloat(displayedNum) * -1;
                } else if (action === 'percent') {
                    display.value = parseFloat(displayedNum) / 100;
                }
            });
        }

        // Alternar campos de cuotas
        function toggleInstallments() {
            const type = document.getElementById('type').value;
            const fields = document.getElementById('installmentFields');
            fields.style.display = type === 'expense' ? '' : 'none';
            
            if (type === 'income') {
                document.getElementById('totalInstallments').value = 1;
            }
        }
        // Agregar transacción
        document.getElementById('transactionForm').addEventListener('submit', (e) => {
            e.preventDefault();
            
            const type = document.getElementById('type').value;
            // El usuario ahora ingresa el monto de la cuota en el campo "Monto".
            const installmentAmount = parseFloat(document.getElementById('amount').value);
            const description = document.getElementById('description').value;
            const totalInstallments = parseInt(document.getElementById('totalInstallments').value) || 1;

            if (!installmentAmount || !description) {
                return showNotification('Por favor, completa el monto y la descripción.', true);
            }
            
            // El monto total se calcula multiplicando la cuota por el número de cuotas para los gastos.
            const totalAmount = type === 'expense' ? installmentAmount * totalInstallments : installmentAmount;

            const transaction = {
                type,
                amount: totalAmount, // Monto total de la transacción
                description,
                date: new Date().toISOString(),
                totalInstallments: type === 'expense' ? totalInstallments : 1,
                currentInstallment: 1,
                paidInstallments: 0,
                installmentAmount: installmentAmount, // Monto de la cuota que ingresó el usuario
                isPaid: type === 'income' // Los ingresos se pagan de una
            };

            let savePromise;

            // Si es un ingreso, va al historial directo. Los gastos (todos) van a transacciones pendientes.
            if (type === 'income') {
                savePromise = db.collection('history').add({
                    ...transaction,
                    paidDate: new Date().toISOString(),
                    installmentNumber: 1
                });
            } else {
                savePromise = db.collection('transactions').add(transaction); // Todos los gastos van a pendientes
            }
            savePromise.then(() => {
                // Solo limpiar si se guardó exitosamente
                resetForm();
                showNotification('Transacción agregada correctamente');
            }).catch((error) => {
                showNotification("Error al guardar: " + error.message, true);
            });
        });

        // Limpiar y reiniciar el formulario
        function resetForm() {
            // Guardar el tipo actual antes de resetear para no obligar a cambiarlo de nuevo
            const currentType = document.getElementById('type').value;

            const form = document.getElementById('transactionForm');
            if (form) form.reset();
            
            // Forzar limpieza manual de los campos para asegurar que se borren
            document.getElementById('amount').value = '';
            document.getElementById('description').value = '';
            document.getElementById('type').value = currentType; // Mantener el tipo seleccionado (Gasto/Ingreso)
            document.getElementById('totalInstallments').value = '1';

            // Después de reiniciar, asegúrate de que la vista de cuotas se actualice correctamente
            toggleInstallments();
        }

        // Actualizar dashboard
        function updateDashboard() {
            const now = new Date();
            const currentMonth = now.getMonth();
            const currentYear = now.getFullYear();

            // Filtrar Ingresos del mes actual
            const income = history
                .filter(t => {
                    const d = new Date(t.paidDate || t.date);
                    return t.type === 'income' && d.getMonth() === currentMonth && d.getFullYear() === currentYear;
                })
                .reduce((sum, t) => sum + t.amount, 0);
            
            // Filtrar Gastos YA pagados del mes actual
            const paidExpenses = history
                .filter(t => {
                    const d = new Date(t.paidDate || t.date);
                    return t.type === 'expense' && d.getMonth() === currentMonth && d.getFullYear() === currentYear;
                })
                .reduce((sum, t) => sum + t.installmentAmount, 0);
            
            // Calcular cuotas pendientes para el mes actual
            const monthlyPendingInstallments = transactions
                .filter(t => !t.isPaid && t.type === 'expense') // Considerar TODOS los gastos pendientes
                .reduce((sum, t) => {
                    const transactionDate = new Date(t.date);
                    const installmentDueDate = new Date(transactionDate);
                    
                    // La cuota N vence N-1 meses después de la transacción.
                    // Para un gasto único, totalInstallments=1, currentInstallment=1 -> 1-1=0 -> vence el mismo mes.
                    // Para cuotas, la primera (current=1) vence el mismo mes. La segunda (current=2) el mes siguiente.
                    installmentDueDate.setMonth(transactionDate.getMonth() + t.currentInstallment - 1);
 
                    if (installmentDueDate.getMonth() === currentMonth && installmentDueDate.getFullYear() === currentYear) {
                        return sum + t.installmentAmount;
                    }
                    return sum;
                }, 0);
            
            // Gastos Totales = Lo pagado + Lo pendiente de pagar este mes
            const totalExpenses = paidExpenses + monthlyPendingInstallments;
            const balance = income - totalExpenses;
            
            // Verificamos que los elementos existan antes de actualizarlos para evitar errores
            const totalIncomeEl = document.getElementById('totalIncome');
            const totalExpensesEl = document.getElementById('totalExpenses');
            const balanceEl = document.getElementById('balance');

            if (totalIncomeEl) totalIncomeEl.textContent = formatMoney(income);
            // Mostrar solo lo pendiente ("lo que hay que pagar") en lugar de la suma total
            if (totalExpensesEl) totalExpensesEl.textContent = formatMoney(monthlyPendingInstallments);
            if (balanceEl) balanceEl.textContent = formatMoney(balance);
        }

        // Renderizar listas
        function renderLists() {
            renderCurrentList();
            renderHistoryList('all');
            renderFuturePaymentsList();
        }

        function renderCurrentList() {
            const list = document.getElementById('currentList');
            if (!list) return;

            // Si no hay datos en ninguna de las fuentes, limpiar y salir.
            if (transactions.length === 0 && history.length === 0) {
                list.innerHTML = '<li class="empty-state">No hay transacciones para el mes actual</li>';
                return;
            }
            const now = new Date();
            const currentMonth = now.getMonth();
            const currentYear = now.getFullYear();

            // Obtener transacciones pendientes que vencen este mes
            const pendingThisMonth = transactions.filter(t => {
                const transactionDate = new Date(t.date);
                const installmentDueDate = new Date(transactionDate);
                installmentDueDate.setMonth(transactionDate.getMonth() + t.currentInstallment - 1);
                return installmentDueDate.getMonth() === currentMonth && installmentDueDate.getFullYear() === currentYear;
            });

            // Obtener transacciones pagadas este mes
            const paidThisMonth = history.filter(h => {
                const paidDate = new Date(h.paidDate);
                return paidDate.getMonth() === currentMonth && paidDate.getFullYear() === currentYear;
            });

            const currentTransactions = [...pendingThisMonth, ...paidThisMonth]
                .sort((a, b) => new Date(b.date || b.paidDate) - new Date(a.date || a.paidDate));

            if (currentTransactions.length === 0) {
                list.innerHTML = '<li class="empty-state">No hay transacciones para el mes actual</li>';
                return;
            }

            list.innerHTML = currentTransactions.map(t => {
                const isInstallment = t.totalInstallments > 1;
                const isPending = !t.isPaid;
                const installmentNum = t.installmentNumber || t.currentInstallment || 1;
                
                // Decidir qué botones mostrar
                let actionButtons = '';
                if (isPending) {
                    // Ahora permitimos pagar directamente la cuota desde aquí
                    const btnText = isInstallment ? 'Pagar Cuota' : 'Pagar';
                    actionButtons = `<button class="btn-small success flex items-center gap-1" onclick="payInstallment('${t.id}')"><i class="ph-bold ph-check"></i> ${btnText}</button>`;
                    actionButtons += ` <button class="btn-small danger flex items-center gap-1" onclick="deleteTransaction('${t.id}')"><i class="ph-bold ph-trash"></i></button>`;
                } else {
                    actionButtons = `
                        <button class="btn-small secondary flex items-center gap-1" onclick="deleteFromHistory('${t.id}')"><i class="ph-bold ph-trash"></i></button>
                    `;
                }
                
                return `
                    <li class="transaction-item">
                        <div class="transaction-info">
                            <div class="transaction-name">
                                ${t.description}
                                ${isInstallment ? `<span class="installment-badge">Cuota ${installmentNum}/${t.totalInstallments}</span>` : ''}
                            </div>
                            <div class="transaction-meta">
                                ${formatDate(t.date || t.paidDate)} • 
                                ${t.type === 'income' ? 'Ingreso' : 'Gasto'}
                                ${isPending ? ' • Pendiente' : ' • Pagado'}
                            </div>
                        </div>
                        <div class="transaction-amount ${t.type}">
                            ${t.type === 'income' ? '+' : '-'}${formatMoney(t.installmentAmount || t.amount)}
                        </div>
                        <div class="actions">
                            ${actionButtons}
                        </div>
                    </li>
                `;
            }).join('');
        }

        function renderHistoryList(filter) {
            const list = document.getElementById('historyList');
            let filteredHistory = [...history];
            
            if (filter !== 'all') {
                if (filter === 'installment') {
                    filteredHistory = history.filter(h => h.totalInstallments > 1);
                } else {
                    filteredHistory = history.filter(h => h.type === filter);
                }
            }

            filteredHistory.sort((a, b) => new Date(b.paidDate) - new Date(a.paidDate));

            if (filteredHistory.length === 0) {
                list.innerHTML = '<li class="empty-state">No hay registros en el historial</li>';
                return;
            }

            list.innerHTML = filteredHistory.map(h => `
                <li class="transaction-item">
                    <div class="transaction-info">
                        <div class="transaction-name">
                            ${h.description}
                            ${h.totalInstallments > 1 ? `<span class="installment-badge">Cuota ${h.installmentNumber}/${h.totalInstallments}</span>` : ''}
                        </div>
                        <div class="transaction-meta">
                            Pagado el ${formatDate(h.paidDate)} • 
                            ${h.type === 'income' ? 'Ingreso' : 'Gasto'}
                        </div>
                    </div>
                    <div class="transaction-amount ${h.type}">
                        ${h.type === 'income' ? '+' : '-'}${formatMoney(h.installmentAmount || h.amount)}
                    </div>
                    <div class="actions">
                        <button class="btn-small danger flex items-center gap-1" onclick="deleteFromHistory('${h.id}')"><i class="ph-bold ph-trash"></i></button>
                    </div>
                </li>
            `).join('');
        }

        // Renderizar lista de pagos futuros
        function renderFuturePaymentsList() {
            const listContainer = document.getElementById('futurePaymentsList');
            if (!listContainer) return;

            // Si no hay transacciones pendientes, limpiar la lista y salir.
            if (transactions.length === 0) {
                listContainer.innerHTML = '<div class="empty-state">No hay pagos programados para meses futuros.</div>';
                return;
            }
            const now = new Date();
            const currentMonth = now.getMonth();
            const currentYear = now.getFullYear();

            const futurePayments = [];

            transactions
                .filter(t => !t.isPaid && t.type === 'expense') // Considerar todos los gastos pendientes
                .forEach(t => {
                    const transactionDate = new Date(t.date);
                    // Iterar sobre las cuotas que aún no se han pagado
                    for (let i = t.currentInstallment; i <= t.totalInstallments; i++) {
                        const installmentDueDate = new Date(transactionDate);
                        // Usar la misma lógica de cálculo de vencimiento que en el dashboard
                        installmentDueDate.setMonth(transactionDate.getMonth() + i - 1);

                        // Solo considerar meses futuros
                        if (installmentDueDate.getFullYear() > currentYear || 
                           (installmentDueDate.getFullYear() === currentYear && installmentDueDate.getMonth() > currentMonth)) {
                            
                            futurePayments.push({
                                description: t.description,
                                amount: t.installmentAmount,
                                installmentNumber: i,
                                totalInstallments: t.totalInstallments,
                                dueDate: installmentDueDate
                            });
                        }
                    }
                });

            if (futurePayments.length === 0) {
                listContainer.innerHTML = '<div class="empty-state">No hay pagos programados para meses futuros.</div>';
                return;
            }

            // Agrupar por mes
            const groupedByMonth = futurePayments.reduce((acc, payment) => {
                const monthKey = `${payment.dueDate.getFullYear()}-${String(payment.dueDate.getMonth()).padStart(2, '0')}`;
                if (!acc[monthKey]) {
                    acc[monthKey] = [];
                }
                acc[monthKey].push(payment);
                return acc;
            }, {});

            // Ordenar meses cronológicamente
            const sortedMonths = Object.keys(groupedByMonth).sort();

            let html = '';
            sortedMonths.forEach(monthKey => {
                const [year, month] = monthKey.split('-');
                const monthName = new Date(year, month, 1).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
                
                html += `<h3 class="section-title flex items-center gap-2" style="text-transform: capitalize; margin-top: 20px; font-size: 1.2em;"><i class="ph-duotone ph-calendar-blank"></i> ${monthName}</h3>`;
                html += '<ul class="transaction-list">';

                groupedByMonth[monthKey].forEach(p => {
                    html += `
                        <li class="transaction-item">
                            <div class="transaction-info">
                                <div class="transaction-name">
                                    ${p.description}
                                    <span class="installment-badge">Cuota ${p.installmentNumber}/${p.totalInstallments}</span>
                                </div>
                            </div>
                            <div class="transaction-amount expense">-${formatMoney(p.amount)}</div>
                        </li>
                    `;
                });

                html += '</ul>';
            });

            listContainer.innerHTML = html;
        }

        // Pagar cuota (reemplaza el sistema de modal)
        function payInstallment(id) {
            showConfirmationModal('¿Confirmas el pago de esta cuota?', () => {
                const index = transactions.findIndex(t => t.id === id);
                if (index === -1) return;
                
                const transaction = transactions[index];
                
                // Agregar al historial en Firebase
                const historyItem = {
                    ...transaction,
                    paidDate: new Date().toISOString(),
                    installmentNumber: transaction.currentInstallment,
                    isPaid: true
                };
                delete historyItem.id; // Dejar que Firebase genere un nuevo ID para el historial
                db.collection('history').add(historyItem);
                
                const newPaid = transaction.paidInstallments + 1;
                const newCurrent = transaction.currentInstallment + 1;
                
                if (newPaid >= transaction.totalInstallments) {
                    db.collection('transactions').doc(id).delete();
                } else {
                    db.collection('transactions').doc(id).update({
                        paidInstallments: newPaid,
                        currentInstallment: newCurrent
                    });
                }
                
                showNotification('Cuota pagada correctamente.');
            });
        }

        // Eliminar transacción pendiente
        function deleteTransaction(id) {
            showConfirmationModal('¿Estás seguro de eliminar esta transacción?', () => {
                db.collection('transactions').doc(id).delete();
                showNotification('Transacción eliminada');
            });
        }

        // Eliminar del historial
        function deleteFromHistory(id) {
            showConfirmationModal('¿Estás seguro de eliminar este registro del historial?', () => {
                db.collection('history').doc(id).delete();
                showNotification('Registro eliminado del historial');
            });
        }

        // Mostrar modal de confirmación
        function showConfirmationModal(message, onConfirm) {
            onConfirmCallback = onConfirm;
            
            const modal = document.getElementById('confirmationModal');
            document.getElementById('confirmationMessage').textContent = message;
            modal.classList.add('active');
        }

        // Cambiar tabs
        function switchTab(tabName, element) {
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
            
            if (element) element.classList.add('active');
            document.getElementById(tabName).classList.add('active');
        }

        // Filtrar historial
        function filterHistory(type, element) {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            if (element) element.classList.add('active');
            renderHistoryList(type);
        }

        // Utilidades
        function formatMoney(amount) {
            return '$' + amount.toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
        }

        function formatDate(dateString) {
            const date = new Date(dateString);
            return date.toLocaleDateString('es-ES', { 
                day: '2-digit', 
                month: 'short', 
                year: 'numeric' 
            });
        }

        function showNotification(message, isError = false) {
            // Crear notificación temporal
            const notif = document.createElement('div');
            notif.className = 'notification';
            if (isError) {
                notif.classList.add('error');
            }
            notif.textContent = message;
            document.body.appendChild(notif);
            
            setTimeout(() => {
                notif.remove();
            }, 3000);
        }
