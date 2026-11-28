// Маски ввода. В шаблоне «0» — это цифра, остальные символы вставляются как есть.
const MASKS = {
  passport: { pattern: '00 00 000000', stripCountryCode: false }, // 45 09 123456
  phone: { pattern: '+7 (000) 000-00-00', stripCountryCode: true }, // +7 (916) 123-45-67
};

/** Раскладывает цифры по шаблону. ends[i] — позиция в тексте сразу после i-й цифры. */
function applyMask(digits, pattern) {
  let text = '';
  const ends = [];
  let i = 0;

  for (const ch of pattern) {
    if (i >= digits.length) break;
    if (ch === '0') {
      text += digits[i];
      i += 1;
      ends.push(text.length);
    } else {
      text += ch;
    }
  }
  return { text, ends };
}

/**
 * Подключает маску к полю ввода: форматирует при вводе и вставке,
 * сохраняет положение курсора и позволяет стирать символы-разделители.
 * @param {HTMLInputElement} input
 * @param {'passport' | 'phone'} type
 */
export function attachMask(input, type) {
  const { pattern, stripCountryCode } = MASKS[type];
  const maxDigits = [...pattern].filter((ch) => ch === '0').length;
  let previousCount = 0;

  input.addEventListener('input', (event) => {
    const raw = input.value;
    const caret = input.selectionStart ?? raw.length;

    let digits = raw.replace(/\D/g, '');
    let before = raw.slice(0, caret).replace(/\D/g, '').length; // цифр левее курсора

    // «7» из шаблона или «8» при вставке номера — это код страны, а не часть номера
    if (stripCountryCode && /^[78]/.test(digits)) {
      digits = digits.slice(1);
      before = Math.max(0, before - 1);
    }

    // Backspace по разделителю: цифры не изменились — удаляем цифру перед ним
    if (event.inputType === 'deleteContentBackward' && digits.length === previousCount && before > 0) {
      digits = digits.slice(0, before - 1) + digits.slice(before);
      before -= 1;
    }

    digits = digits.slice(0, maxDigits);
    before = Math.min(before, digits.length);

    const { text, ends } = applyMask(digits, pattern);
    input.value = text;
    previousCount = digits.length;

    let position = text.length;
    if (before < digits.length) {
      position = before === 0 ? ends[0] - 1 : ends[before - 1];
    }
    input.setSelectionRange(position, position);
  });
}
