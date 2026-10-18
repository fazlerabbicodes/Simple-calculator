const display = document.querySelector('.display');
const buttons = document.querySelectorAll('button');

let currentInput = '0';
let previousInput = null;
let operator = null;
let shouldResetDisplay = false;

// Update screen text and auto-scale font size
function updateDisplay() {
    display.textContent = currentInput;

    const length = currentInput.length;
    if (length <= 7) {
        display.style.fontSize = '4rem';
    } else if (length <= 10) {
        display.style.fontSize = '2.8rem';
    } else if (length <= 14) {
        display.style.fontSize = '2rem';
    } else {
        display.style.fontSize = '1.4rem';
    }
}

// Math calculation engine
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

// Strip floating-point math artifacts
function formatResult(val) {
    if (typeof val === 'string') return val;
    return `${parseFloat(val.toFixed(8))}`;
}

// Handle digits (0-9)
function handleNumber(num) {
    if (currentInput === '0' || shouldResetDisplay) {
        currentInput = num;
        shouldResetDisplay = false;
    } else {
        currentInput += num;
    }
}

// Handle decimal point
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

// Handle operator inputs (+, -, *, /, ^)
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

// Evaluate total (=)
function handleEquals() {
    if (operator === null || shouldResetDisplay) return;

    const result = calculate(previousInput, currentInput, operator);
    currentInput = result === 'Error' ? 'Error' : formatResult(result);

    previousInput = null;
    operator = null;
    shouldResetDisplay = true;
}

// All Clear (AC)
function clearAll() {
    currentInput = '0';
    previousInput = null;
    operator = null;
    shouldResetDisplay = false;
}

// Backspace / Single character clear (C)
function clearEntry() {
    if (currentInput.length > 1 && currentInput !== 'Error') {
        currentInput = currentInput.slice(0, -1);
    } else {
        currentInput = '0';
    }
}

// Clean percentage calculation (%)
function handlePercentage() {
    if (currentInput !== 'Error') {
        const val = parseFloat(currentInput) / 100;
        currentInput = formatResult(val);
    }
}

// Main logic router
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

// Flash visual button feedback on keyboard press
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

// 1. Mouse Click Events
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

// 2. Keyboard Keydown Events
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

// Initial boot
updateDisplay();