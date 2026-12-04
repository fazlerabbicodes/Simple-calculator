/**
 * Calculator Pro - Modern Scientific Calculator
 * Features: Basic arithmetic, scientific functions, DEG/RAD mode, memory,
 * repeated equals, interactive history, clipboard copy, keyboard support,
 * responsive design, and dark/light theme toggle.
 */

// ============================================
// Configuration & Constants
// ============================================
const CONFIG = {
  maxDigits: 15,
  precision: 12,
  historyLimit: 50,
  themeStorageKey: 'calculator-pro-theme',
  autoScaleThresholds: [
    { length: 9, sizeClass: 'fs-xl' },
    { length: 12, sizeClass: 'fs-lg' },
    { length: 15, sizeClass: 'fs-md' },
    { length: 18, sizeClass: 'fs-sm' },
    { length: Infinity, sizeClass: 'fs-xs' }
  ],
  keyboardMap: {
    // Numbers
    '0': { action: 'number', value: '0' },
    '1': { action: 'number', value: '1' },
    '2': { action: 'number', value: '2' },
    '3': { action: 'number', value: '3' },
    '4': { action: 'number', value: '4' },
    '5': { action: 'number', value: '5' },
    '6': { action: 'number', value: '6' },
    '7': { action: 'number', value: '7' },
    '8': { action: 'number', value: '8' },
    '9': { action: 'number', value: '9' },
    // Operators
    '+': { action: 'operator', value: '+' },
    '-': { action: 'operator', value: '-' },
    '*': { action: 'operator', value: '*' },
    '/': { action: 'operator', value: '/' },
    '^': { action: 'function', value: 'pow' },
    // Special
    'Enter': { action: 'equals' },
    '=': { action: 'equals' },
    '.': { action: 'decimal' },
    'Backspace': { action: 'backspace' },
    'Escape': { action: 'clear-all' },
    'Delete': { action: 'clear-entry' },
    'c': { action: 'clear-entry' },
    'C': { action: 'clear-entry' },
    '%': { action: 'percentage' },
    // Scientific functions
    's': { action: 'function', value: 'sin' },
    'o': { action: 'function', value: 'cos' },
    't': { action: 'function', value: 'tan' },
    'l': { action: 'function', value: 'log' },
    'n': { action: 'function', value: 'ln' },
    'r': { action: 'function', value: 'sqrt' },
    'p': { action: 'function', value: 'pi' },
    'e': { action: 'function', value: 'e' },
    'y': { action: 'function', value: 'pow' },
    'd': { action: 'toggle-angle' },
    'D': { action: 'toggle-angle' },
    // Memory
    'm': { action: 'memory', value: 'recall' },
    'M': { action: 'memory', value: 'store' },
    'a': { action: 'memory', value: 'add' },
    'A': { action: 'memory', value: 'clear' }
  }
};

// ============================================
// Mathematical Engine (Pure Functions)
// ============================================
const MathEngine = {
  parse(num) {
    const parsed = parseFloat(num);
    return Number.isNaN(parsed) ? 0 : parsed;
  },

  snapZero(value) {
    return Math.abs(value) < 1e-12 ? 0 : value;
  },

  toRadians(value, angleMode) {
    return angleMode === 'deg' ? (value * Math.PI) / 180 : value;
  },

  formatExponential(value) {
    return value.toExponential(8).replace(/\.?0+e/, 'e');
  },

  format(value, maxDigits = CONFIG.maxDigits) {
    if (typeof value === 'string') return value;
    if (!Number.isFinite(value)) return 'Error';
    if (value === 0) return '0';

    const abs = Math.abs(value);
    if (abs >= 1e12 || abs < 1e-6) {
      return this.formatExponential(value);
    }

    const rounded = Number(value.toPrecision(CONFIG.precision));
    const str = Object.is(rounded, -0) ? '0' : rounded.toString();

    return str.replace(/[-.]/g, '').length > maxDigits
      ? this.formatExponential(value)
      : str;
  },

  formatWithCommas(raw) {
    if (raw === 'Error' || /[eE]/.test(raw)) return raw;

    const isNegative = raw.startsWith('-');
    const unsigned = isNegative ? raw.slice(1) : raw;
    const [intPart, decPart] = unsigned.split('.');
    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

    return `${isNegative ? '-' : ''}${formattedInt}${decPart !== undefined ? `.${decPart}` : ''}`;
  },

  binaryOps: {
    '+': (a, b) => a + b,
    '-': (a, b) => a - b,
    '*': (a, b) => a * b,
    '/': (a, b) => (b === 0 ? 'Error' : a / b),
    '^': (a, b) => Math.pow(a, b)
  },

  unaryOps: {
    sin: (a, mode) => MathEngine.snapZero(Math.sin(MathEngine.toRadians(a, mode))),
    cos: (a, mode) => MathEngine.snapZero(Math.cos(MathEngine.toRadians(a, mode))),
    tan: (a, mode) => {
      const rad = MathEngine.toRadians(a, mode);
      if (Math.abs(Math.cos(rad)) < 1e-12) return 'Error';
      return MathEngine.snapZero(Math.tan(rad));
    },
    log: (a) => (a <= 0 ? 'Error' : Math.log10(a)),
    ln: (a) => (a <= 0 ? 'Error' : Math.log(a)),
    sqrt: (a) => (a < 0 ? 'Error' : Math.sqrt(a)),
    '%': (a) => a / 100
  },

  constants: {
    pi: Math.PI,
    e: Math.E
  },

  calculate(a, b, operator) {
    const op = this.binaryOps[operator];
    if (!op) return 'Error';
    const result = op(this.parse(a), this.parse(b));
    return this.format(result);
  },

  calculateUnary(value, operator, angleMode = 'deg') {
    const op = this.unaryOps[operator];
    if (!op) return value;
    const result = op(this.parse(value), angleMode);
    return this.format(result);
  },

  getConstant(name) {
    return this.format(this.constants[name] ?? 0);
  }
};

// ============================================
// Calculator State Manager
// ============================================
class CalculatorState {
  constructor() {
    this.memory = 0;
    this.history = [];
    this.angleMode = 'deg';
    this.reset();
  }

  reset() {
    this.current = '0';
    this.previous = null;
    this.operator = null;
    this.waitingForOperand = false;
    this.expression = '';
    this.lastOperation = null;
  }

  memoryStore() {
    if (this.current === 'Error') return;
    this.memory = MathEngine.parse(this.current);
  }

  memoryRecall() {
    this.current = MathEngine.format(this.memory);
    this.waitingForOperand = this.operator === null;
  }

  memoryClear() {
    this.memory = 0;
  }

  memoryAdd() {
    if (this.current === 'Error') return;
    this.memory += MathEngine.parse(this.current);
    if (Math.abs(this.memory) < 1e-12) this.memory = 0;
  }

  toggleAngleMode() {
    this.angleMode = this.angleMode === 'deg' ? 'rad' : 'deg';
    return this.angleMode;
  }

  addToHistory(expression, result) {
    this.history.unshift({ expression, result, timestamp: Date.now() });
    if (this.history.length > CONFIG.historyLimit) {
      this.history.pop();
    }
  }

  clearHistory() {
    this.history = [];
  }

  getOperatorSymbol(op) {
    const symbols = { '+': '+', '-': '−', '*': '×', '/': '÷', '^': '^' };
    return symbols[op] || op;
  }

  formatForExpression(value) {
    if (value === 'Error') return 'Error';
    return MathEngine.formatWithCommas(MathEngine.format(MathEngine.parse(value)));
  }

  buildExpression() {
    if (this.previous !== null && this.operator) {
      const opSymbol = this.getOperatorSymbol(this.operator);
      return `${this.formatForExpression(this.previous)} ${opSymbol}`;
    }
    return '';
  }
}

// ============================================
// UI Controller
// ============================================
class CalculatorUI {
  constructor(state) {
    this.state = state;
    this.display = document.getElementById('mainDisplay');
    this.historyDisplay = document.getElementById('historyDisplay');
    this.memoryIndicator = document.getElementById('memoryIndicator');
    this.angleToggle = document.getElementById('angleToggle');
    this.themeToggle = document.getElementById('themeToggle');
    this.historyToggle = document.getElementById('historyToggle');
    this.historyDrawer = document.getElementById('historyDrawer');
    this.historyList = document.getElementById('historyList');
    this.clearHistoryBtn = document.getElementById('clearHistoryBtn');
    this.closeHistoryBtn = document.getElementById('closeHistoryBtn');
    this.copyBtn = document.getElementById('copyBtn');
    this.copyFeedback = document.getElementById('copyFeedback');

    this.keyboardActiveTimeouts = new Map();
    this.copyTimeout = null;

    this.initTheme();
    this.initEventListeners();
    this.renderHistoryDrawer();
    this.updateDisplay();
  }

  initTheme() {
    const saved = localStorage.getItem(CONFIG.themeStorageKey);
    if (saved === 'dark' || saved === 'light') {
      document.documentElement.dataset.theme = saved;
    }
    this.syncThemeColorMeta();
  }

  toggleTheme() {
    const currentIsLight =
      document.documentElement.dataset.theme === 'light' ||
      (!document.documentElement.dataset.theme &&
        window.matchMedia('(prefers-color-scheme: light)').matches);

    const nextTheme = currentIsLight ? 'dark' : 'light';
    document.documentElement.dataset.theme = nextTheme;
    localStorage.setItem(CONFIG.themeStorageKey, nextTheme);
    this.syncThemeColorMeta();
  }

  syncThemeColorMeta() {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    const isLight =
      document.documentElement.dataset.theme === 'light' ||
      (!document.documentElement.dataset.theme &&
        window.matchMedia('(prefers-color-scheme: light)').matches);
    meta.setAttribute('content', isLight ? '#edf2f8' : '#070a12');
  }

  initEventListeners() {
    // Keypad delegation
    document.querySelector('.button-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('.btn');
      if (!btn) return;
      this.executeAction(btn.dataset);
    });

    // Header & drawer controls
    this.angleToggle.addEventListener('click', () => this.toggleAngleMode());
    this.themeToggle.addEventListener('click', () => this.toggleTheme());
    this.historyToggle.addEventListener('click', () => this.toggleHistoryDrawer());
    this.closeHistoryBtn.addEventListener('click', () => this.toggleHistoryDrawer(false));
    this.clearHistoryBtn.addEventListener('click', () => {
      this.state.clearHistory();
      this.renderHistoryDrawer();
    });
    this.copyBtn.addEventListener('click', () => this.copyCurrentValue());

    // Recall result from history item
    this.historyList.addEventListener('click', (e) => {
      const item = e.target.closest('.history-item-btn');
      if (!item) return;
      this.state.current = item.dataset.result;
      this.state.waitingForOperand = this.state.operator === null;
      this.toggleHistoryDrawer(false);
      this.updateDisplay();
    });

    // Keyboard input
    window.addEventListener('keydown', (e) => this.handleKeydown(e));
    window.addEventListener('keyup', (e) => this.handleKeyup(e));

    // Prevent context menu on long press on mobile buttons
    document.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.btn')) e.preventDefault();
    });
  }

  executeAction({ action, value }) {
    switch (action) {
      case 'number':
        this.inputNumber(value);
        break;
      case 'decimal':
        this.inputDecimal();
        break;
      case 'operator':
        this.inputOperator(value);
        break;
      case 'equals':
        this.calculate();
        break;
      case 'clear-all':
        this.clearAll();
        break;
      case 'clear-entry':
        this.clearEntry();
        break;
      case 'backspace':
        this.backspace();
        break;
      case 'percentage':
        this.percentage();
        break;
      case 'sign':
        this.toggleSign();
        break;
      case 'function':
        this.scientificFunction(value);
        break;
      case 'memory':
        this.memoryOperation(value);
        break;
      case 'toggle-angle':
        this.toggleAngleMode();
        return;
    }

    this.updateDisplay();
  }

  handleKeydown(e) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;

    // Close history drawer on Escape
    if (e.key === 'Escape' && this.historyDrawer.classList.contains('open')) {
      e.preventDefault();
      this.toggleHistoryDrawer(false);
      return;
    }

    // Let focused header/drawer controls handle Enter & Space natively
    const active = document.activeElement;
    if (
      active &&
      active.matches('button:not(.btn)') &&
      (e.key === 'Enter' || e.key === ' ')
    ) {
      return;
    }

    const mapping = CONFIG.keyboardMap[e.key];
    if (!mapping) return;

    e.preventDefault();
    this.executeAction(mapping);
    this.highlightKeyboardKey(mapping);
  }

  handleKeyup(e) {
    const mapping = CONFIG.keyboardMap[e.key];
    if (mapping) {
      this.unhighlightKeyboardKey(mapping);
    }
  }

  findButton({ action, value }) {
    let selector = `.btn[data-action="${action}"]`;
    if (value) selector += `[data-value="${value}"]`;
    return document.querySelector(selector);
  }

  highlightKeyboardKey(mapping) {
    const btn = this.findButton(mapping);
    if (!btn) return;

    btn.classList.add('keyboard-active');
    const existing = this.keyboardActiveTimeouts.get(btn);
    if (existing) clearTimeout(existing);

    const timeout = setTimeout(() => {
      btn.classList.remove('keyboard-active');
      this.keyboardActiveTimeouts.delete(btn);
    }, 130);

    this.keyboardActiveTimeouts.set(btn, timeout);
  }

  unhighlightKeyboardKey(mapping) {
    const btn = this.findButton(mapping);
    if (!btn) return;

    btn.classList.remove('keyboard-active');
    const existing = this.keyboardActiveTimeouts.get(btn);
    if (existing) {
      clearTimeout(existing);
      this.keyboardActiveTimeouts.delete(btn);
    }
  }

  // ============================================
  // Input & Calculation Handlers
  // ============================================
  inputNumber(num) {
    if (this.state.current === 'Error') {
      this.state.reset();
      this.state.current = num;
      return;
    }

    if (this.state.waitingForOperand) {
      if (this.state.operator === null) {
        this.state.expression = '';
        this.state.lastOperation = null;
      }
      this.state.current = num;
      this.state.waitingForOperand = false;
      return;
    }

    const digitCount = this.state.current.replace(/[-.]/g, '').length;
    if (digitCount >= CONFIG.maxDigits) return;

    if (this.state.current === '0') {
      this.state.current = num;
    } else if (this.state.current === '-0') {
      this.state.current = `-${num}`;
    } else {
      this.state.current += num;
    }
  }

  inputDecimal() {
    if (this.state.current === 'Error') {
      this.state.reset();
      this.state.current = '0.';
      return;
    }

    if (this.state.waitingForOperand) {
      if (this.state.operator === null) {
        this.state.expression = '';
        this.state.lastOperation = null;
      }
      this.state.current = '0.';
      this.state.waitingForOperand = false;
      return;
    }

    if (!this.state.current.includes('.')) {
      this.state.current += '.';
    }
  }

  inputOperator(nextOperator) {
    if (this.state.current === 'Error') return;

    if (this.state.operator && !this.state.waitingForOperand) {
      const result = MathEngine.calculate(
        this.state.previous,
        this.state.current,
        this.state.operator
      );
      this.state.current = result;
      if (result === 'Error') {
        this.state.previous = null;
        this.state.operator = null;
        this.state.waitingForOperand = true;
        this.state.expression = '';
        return;
      }
      this.state.previous = result;
    } else {
      this.state.previous = this.state.current;
    }

    this.state.operator = nextOperator;
    this.state.waitingForOperand = true;
    this.state.lastOperation = null;
    this.state.expression = this.state.buildExpression();
  }

  calculate() {
    if (this.state.current === 'Error') return;

    // Repeat last operation if '=' is pressed consecutively
    if (this.state.operator === null) {
      if (!this.state.lastOperation) return;
      const { operator, operand } = this.state.lastOperation;
      const left = this.state.current;
      const result = MathEngine.calculate(left, operand, operator);
      const expr = `${this.state.formatForExpression(left)} ${this.state.getOperatorSymbol(operator)} ${this.state.formatForExpression(operand)} =`;

      this.state.expression = expr;
      this.state.current = result;
      this.state.waitingForOperand = true;

      if (result !== 'Error') {
        this.state.addToHistory(expr, result);
        this.renderHistoryDrawer();
      } else {
        this.state.lastOperation = null;
      }
      return;
    }

    // If user presses '=' right after an operator, apply it with the displayed operand
    const rightOperand = this.state.current;
    const leftOperand = this.state.previous;
    const operator = this.state.operator;
    const result = MathEngine.calculate(leftOperand, rightOperand, operator);
    const expr = `${this.state.formatForExpression(leftOperand)} ${this.state.getOperatorSymbol(operator)} ${this.state.formatForExpression(rightOperand)} =`;

    this.state.expression = expr;
    this.state.current = result;
    this.state.previous = null;
    this.state.operator = null;
    this.state.waitingForOperand = true;

    if (result !== 'Error') {
      this.state.lastOperation = { operator, operand: rightOperand };
      this.state.addToHistory(expr, result);
      this.renderHistoryDrawer();
    } else {
      this.state.lastOperation = null;
    }
  }

  clearAll() {
    this.state.reset();
  }

  clearEntry() {
    if (this.state.current === 'Error') {
      this.state.reset();
      return;
    }
    this.state.current = '0';
    this.state.waitingForOperand = false;
    if (this.state.operator === null) {
      this.state.expression = '';
      this.state.lastOperation = null;
    }
  }

  backspace() {
    if (this.state.current === 'Error') {
      this.state.reset();
      return;
    }
    if (this.state.waitingForOperand) return;

    const sliced = this.state.current.slice(0, -1);
    this.state.current = !sliced || sliced === '-' || sliced === '-0' ? '0' : sliced;
  }

  percentage() {
    if (this.state.current === 'Error') return;

    if (
      (this.state.operator === '+' || this.state.operator === '-') &&
      this.state.previous !== null
    ) {
      const prev = MathEngine.parse(this.state.previous);
      const curr = MathEngine.parse(this.state.current);
      this.state.current = MathEngine.format((prev * curr) / 100);
      this.state.waitingForOperand = false;
    } else {
      this.state.current = MathEngine.calculateUnary(this.state.current, '%');
      this.state.waitingForOperand = this.state.operator === null;
    }
  }

  toggleSign() {
    if (this.state.current === 'Error' || this.state.current === '0') return;

    if (this.state.current.startsWith('-')) {
      this.state.current = this.state.current.slice(1);
    } else {
      this.state.current = `-${this.state.current}`;
    }

    if (this.state.operator !== null) {
      this.state.waitingForOperand = false;
    }
  }

  scientificFunction(func) {
    if (func === 'pi' || func === 'e') {
      if (this.state.current === 'Error') this.state.reset();
      this.state.current = MathEngine.getConstant(func);
      this.state.waitingForOperand = this.state.operator === null;
      if (this.state.operator === null) {
        this.state.expression = func === 'pi' ? 'π' : 'e';
      }
      return;
    }

    if (func === 'pow') {
      this.inputOperator('^');
      return;
    }

    if (this.state.current === 'Error') {
      this.state.reset();
    }

    const inputLabel = this.state.formatForExpression(this.state.current);
    const fnLabel = func === 'sqrt' ? `√(${inputLabel})` : `${func}(${inputLabel})`;
    const result = MathEngine.calculateUnary(
      this.state.current,
      func,
      this.state.angleMode
    );

    if (this.state.operator === null) {
      this.state.expression = `${fnLabel} =`;
      if (result !== 'Error') {
        this.state.addToHistory(`${fnLabel} =`, result);
        this.renderHistoryDrawer();
      }
    } else {
      this.state.expression = `${this.state.buildExpression()} ${fnLabel}`;
    }

    this.state.current = result;
    this.state.waitingForOperand = this.state.operator === null;
    this.state.lastOperation = null;
  }

  memoryOperation(op) {
    switch (op) {
      case 'store':
        this.state.memoryStore();
        break;
      case 'recall':
        this.state.memoryRecall();
        break;
      case 'clear':
        this.state.memoryClear();
        break;
      case 'add':
        this.state.memoryAdd();
        break;
    }
  }

  toggleAngleMode() {
    const mode = this.state.toggleAngleMode();
    this.angleToggle.textContent = mode.toUpperCase();
    this.angleToggle.setAttribute('aria-pressed', String(mode === 'rad'));
  }

  toggleHistoryDrawer(force) {
    const isOpen =
      typeof force === 'boolean'
        ? force
        : !this.historyDrawer.classList.contains('open');

    this.historyDrawer.classList.toggle('open', isOpen);
    this.historyDrawer.setAttribute('aria-hidden', String(!isOpen));
    this.historyToggle.setAttribute('aria-expanded', String(isOpen));
  }

  async copyCurrentValue() {
    if (this.state.current === 'Error') return;
    try {
      await navigator.clipboard.writeText(this.state.current);
      this.copyFeedback.classList.add('visible');
      clearTimeout(this.copyTimeout);
      this.copyTimeout = setTimeout(() => {
        this.copyFeedback.classList.remove('visible');
      }, 1300);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  }

  // ============================================
  // Rendering
  // ============================================
  updateDisplay() {
    const formatted = MathEngine.formatWithCommas(this.state.current);
    this.display.textContent = formatted;
    this.display.classList.toggle('error', this.state.current === 'Error');

    this.autoScaleFont(formatted.length);

    if (this.state.expression) {
      this.historyDisplay.textContent = this.state.expression;
      this.historyDisplay.classList.add('has-content');
    } else {
      this.historyDisplay.textContent = '';
      this.historyDisplay.classList.remove('has-content');
    }

    // Memory badge
    const hasMemory = this.state.memory !== 0;
    this.memoryIndicator.hidden = !hasMemory;
    this.memoryIndicator.classList.toggle('visible', hasMemory);
    if (hasMemory) {
      this.memoryIndicator.title = `Memory: ${MathEngine.formatWithCommas(MathEngine.format(this.state.memory))}`;
    }

    // Highlight active pending operator
    this.updateActiveOperatorButton();
  }

  updateActiveOperatorButton() {
    document.querySelectorAll('.btn.is-active').forEach((btn) => {
      btn.classList.remove('is-active');
    });

    if (!this.state.operator || !this.state.waitingForOperand) return;

    const target =
      this.state.operator === '^'
        ? this.findButton({ action: 'function', value: 'pow' })
        : this.findButton({ action: 'operator', value: this.state.operator });

    if (target) target.classList.add('is-active');
  }

  autoScaleFont(length) {
    CONFIG.autoScaleThresholds.forEach((t) => {
      this.display.classList.remove(t.sizeClass);
    });

    for (const threshold of CONFIG.autoScaleThresholds) {
      if (length <= threshold.length) {
        this.display.classList.add(threshold.sizeClass);
        break;
      }
    }
  }

  renderHistoryDrawer() {
    this.historyList.innerHTML = '';

    if (this.state.history.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'history-empty';
      empty.textContent = 'No calculations yet';
      this.historyList.appendChild(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const entry of this.state.history) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'history-item-btn';
      btn.dataset.result = entry.result;

      const exprSpan = document.createElement('span');
      exprSpan.className = 'history-item-expr';
      exprSpan.textContent = entry.expression;

      const resSpan = document.createElement('span');
      resSpan.className = 'history-item-res';
      resSpan.textContent = MathEngine.formatWithCommas(entry.result);

      btn.append(exprSpan, resSpan);
      li.appendChild(btn);
      fragment.appendChild(li);
    }

    this.historyList.appendChild(fragment);
  }
}

// ============================================
// Initialization
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  const state = new CalculatorState();
  const ui = new CalculatorUI(state);
  window.calculator = { state, ui, MathEngine };
});