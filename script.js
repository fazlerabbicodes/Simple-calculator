const display = document.querySelector('.display');
const buttons = document.querySelectorAll('button');

let currentInput = '0';
let previousInput = null;
let operator = null;
let shouldResetDisplay = false;

// Refresh the UI screen
function updateDisplay() {
    display.textContent = currentInput;
}

// Perform calculations
function calculate(a, b, op) {
    const num1 = parseFloat(a);
    const num2 = parseFloat(b);

    switch (op) {
        case '+':
            return num1 + num2;
        case '-':
            return num1 - num2;
        case '*':
            return num1 * num2;
        case '/':
            return num2 === 0 ? 'Error' : num1 / num2;
        case '^':
            return Math.pow(num1, num2);
        default:
            return num2;
    }
}

// Clean floating-point artifacts (e.g., 0.1 + 0.2)
function formatResult(val) {
    if (typeof val === 'string') return val;
    return `${parseFloat(val.toFixed(8))}`;
}

// Number inputs (0-9)
function handleNumber(num) {
    if (currentInput === '0' || shouldResetDisplay) {
        currentInput = num;
        shouldResetDisplay = false;
    } else {
        currentInput += num;
    }
}

// Decimal point input
function handleDecimal() {
    if (shouldResetDisplay) {
        currentInput = '0.';
        shouldResetDisplay = false;
        return;
    }
    if (!currentInput.includes('.')) {
        currentInput += '.';
    }
}

// Operator inputs (+, -, *, /, ^)
function handleOperator(nextOperator) {
    const inputValue = currentInput;

    if (operator && !shouldResetDisplay) {
        const result = calculate(previousInput, inputValue, operator);
        currentInput = formatResult(result);
        previousInput = currentInput;
    } else {
        previousInput = inputValue;
    }

    shouldResetDisplay = true;
    operator = nextOperator;
}

// Equals (=) execution
function handleEquals() {
    if (operator === null || shouldResetDisplay) return;

    const result = calculate(previousInput, currentInput, operator);
    currentInput = result === 'Error' ? 'Error' : formatResult(result);

    previousInput = null;
    operator = null;
    shouldResetDisplay = true;
}

// Clear all (AC)
function clearAll() {
    currentInput = '0';
    previousInput = null;
    operator = null;
    shouldResetDisplay = false;
}

// Backspace / Clear single character (C)
function clearEntry() {
    if (currentInput.length > 1 && currentInput !== 'Error') {
        currentInput = currentInput.slice(0, -1);
    } else {
        currentInput = '0';
    }
}

// Percentage conversion (%)
function handlePercentage() {
    if (currentInput !== 'Error') {
        currentInput = `${parseFloat(currentInput) / 100}`;
    }
}

// Central input dispatcher
function processInput(action) {
    if (!isNaN(action)) {
        handleNumber(action);
    } else if (action === '.') {
        handleDecimal();
    } else if (['+', '-', '*', '/', '^'].includes(action)) {
        handleOperator(action);
    } else if (action === '=' || action === 'Enter') {
        handleEquals();
    } else if (action === 'AC') {
        clearAll();
    } else if (action === 'C' || action === 'Backspace') {
        clearEntry();
    } else if (action === '%') {
        handlePercentage();
    }
    updateDisplay();
}

// Visual active feedback for keyboard presses
function highlightButton(action) {
    const targetButton = Array.from(buttons).find(btn => {
        const text = btn.textContent.trim();

        if (text === action) return true;
        if (action === '^' && (btn.querySelector('sup') || text.includes('X'))) return true;
        if ((action === 'Backspace' || action === 'C') && text === 'C') return true;
        if (action === 'AC' && text === 'AC') return true;
        if ((action === 'Enter' || action === '=') && text === '=') return true;

        return false;
    });

    if (targetButton) {
        targetButton.classList.add('keyboard-active');
        setTimeout(() => {
            targetButton.classList.remove('keyboard-active');
        }, 120);
    }
}

// --- Event Listeners ---

// Mouse clicks
buttons.forEach(button => {
    button.addEventListener('click', () => {
        if (button.querySelector('sup') || button.textContent.includes('X')) {
            processInput('^');
            return;
        }

        const value = button.textContent.trim();
        processInput(value);
    });
});

// Keyboard presses
window.addEventListener('keydown', (e) => {
    const key = e.key;

    if (!isNaN(key)) {
        processInput(key);
        highlightButton(key);
    } else if (key === '.') {
        processInput('.');
        highlightButton('.');
    } else if (['+', '-', '*', '/'].includes(key)) {
        processInput(key);
        highlightButton(key);
    } else if (key === '^') {
        processInput('^');
        highlightButton('^');
    } else if (key === 'Enter' || key === '=') {
        e.preventDefault();
        processInput('=');
        highlightButton('=');
    } else if (key === 'Backspace') {
        processInput('Backspace');
        highlightButton('Backspace');
    } else if (key === 'Escape') {
        processInput('AC');
        highlightButton('AC');
    } else if (key === '%') {
        processInput('%');
        highlightButton('%');
    }
});

// Initialize display
updateDisplay();