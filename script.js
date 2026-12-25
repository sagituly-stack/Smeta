"use strict";

const items = document.querySelector("#items");
const template = document.querySelector("#item-template");
const itemForm = document.querySelector("#item-form");
const itemName = document.querySelector("#item-name");
const itemQuantity = document.querySelector("#item-quantity");
const itemPrice = document.querySelector("#item-price");
const itemPriceLabel = document.querySelector("#item-price-label");
const itemList = document.querySelector("#item-list");
const emptyItems = document.querySelector("#empty-items");
const totalOutput = document.querySelector("#total");
const amountInWordsOutput = document.querySelector("#amount-in-words");
const dateInput = document.querySelector("#estimate-date");
const discountInput = document.querySelector("#discount-rate");
const vatInput = document.querySelector("#vat-rate");
const vatModeInput = document.querySelector("#vat-mode");
const currencyInput = document.querySelector("#currency");
const exchangeCurrencyInput = document.querySelector("#exchange-currency");
const exchangeRateInput = document.querySelector("#exchange-rate");
const exchangeFormatter = new Intl.NumberFormat("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const priceHeading = document.querySelector("#price-heading");
const subtotalOutput = document.querySelector("#subtotal");
const prepaymentInput = document.querySelector("#prepayment");
const prepaymentOutput = document.querySelector("#prepayment-amount");
const balanceOutput = document.querySelector("#balance");
const moneyFormatter = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
const draftKey = "smeta-draft-v1";
const draftFields = {
  sender: document.querySelector('[name="sender"]'),
  recipient: document.querySelector('[name="recipient"]'),
  number: document.querySelector('[name="estimate-number"]'),
  date: dateInput,
  discount: discountInput,
  vat: vatInput,
  vatMode: vatModeInput,
  currency: currencyInput,
  comment: document.querySelector("#comment"),
  prepayment: prepaymentInput,
  exchangeCurrency: exchangeCurrencyInput,
  exchangeRate: exchangeRateInput
};
const itemFields = { name: ".item-name", quantity: ".item-quantity", unit: ".item-unit", price: ".item-price" };
let restoringDraft = true;
let copyTimer;
let copyAttempt = 0;

const tips = [
  "Укажите срок действия цен, чтобы клиент знал, до какого дня действует предложение.",
  "Разделите материалы и работу на отдельные позиции, чтобы клиент видел стоимость каждого этапа.",
  "Проверьте единицы измерения. Цена за час и цена за всю услугу могут сильно отличаться.",
  "Уточните в комментарии, входит ли доставка в стоимость.",
  "Перед отправкой проверьте валюту и ставку НДС.",
  "Запишите размер предоплаты и дату окончательного расчёта."
];
let tipIndex = 0;
const tipOutput = document.getElementById("estimate-tip");
const commentCount = document.getElementById("comment-count");
const termsButton = document.getElementById("toggle-terms");
const terms = document.getElementById("estimate-terms");

// Выбирает приветствие по местному времени и первый случайный совет.
function showGreeting() {
  const hour = new Date().getHours();
  const greeting = document.getElementById("greeting");
  if (hour < 12) {
    greeting.textContent = "Доброе утро!";
  } else if (hour < 18) {
    greeting.textContent = "Добрый день!";
  } else {
    greeting.textContent = "Добрый вечер!";
  }
  tipIndex = Math.floor(Math.random() * tips.length);
  tipOutput.textContent = tips[tipIndex];
}

// Показывает следующий совет и возвращается к первому после последнего.
function showNextTip() {
  tipIndex += 1;
  if (tipIndex === tips.length) {
    tipIndex = 0;
  }
  tipOutput.textContent = tips[tipIndex];
}

// Обновляет счётчик по фактической длине комментария.
function updateCommentCount() {
  commentCount.textContent = draftFields.comment.value.length + " / " + draftFields.comment.maxLength;
}

// Меняет видимость условий, подпись кнопки и состояние для экранных дикторов.
function toggleTerms() {
  terms.hidden = !terms.hidden;
  termsButton.setAttribute("aria-expanded", String(!terms.hidden));
  if (terms.hidden) {
    termsButton.textContent = "Развернуть";
  } else {
    termsButton.textContent = "Свернуть";
  }
}

showGreeting();
document.getElementById("next-tip").addEventListener("click", showNextTip);
draftFields.comment.addEventListener("input", updateCommentCount);
termsButton.addEventListener("click", toggleTerms);

// Преобразует ввод с пробелами и десятичной запятой в число.
function parseNumber(value) {
  const normalized = value.trim().replace(/[\s\u00a0\u202f]/g, "").replace(",", ".");
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return 0;
  const number = Number(normalized);
  if (Number.isNaN(number) || !Number.isFinite(number)) return 0;
  return number;
}

// Округляет денежную сумму до целых единиц.
function safeMoney(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value);
}

// Форматирует сумму с разделителями тысяч и валютой.
function formatMoney(value) {
  return `${moneyFormatter.format(safeMoney(value)).replace(/[\u00a0\u202f]/g, " ")} ${currencyInput.value}`;
}

const priceFormatter = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 15 });

// Сохраняет дробную часть цены за единицу в сообщении и печатной версии.
function formatUnitPrice(price) {
  return priceFormatter.format(price).replace(/[\u00a0\u202f]/g, " ") + " " + currencyInput.value;
}

// Записывает положительную сумму в тенге русскими словами.
function amountInWords(amount) {
  if (!Number.isInteger(amount) || amount <= 0 || amount > 999999999) return "";
  const units = ["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"];
  const teens = ["десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать"];
  const tens = ["", "", "двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"];
  const hundreds = ["", "сто", "двести", "триста", "четыреста", "пятьсот", "шестьсот", "семьсот", "восемьсот", "девятьсот"];
  const words = [];
  for (const [divisor, forms, feminine] of [
    [1000000, ["миллион", "миллиона", "миллионов"], false],
    [1000, ["тысяча", "тысячи", "тысяч"], true],
    [1, [], false]
  ]) {
    const group = Math.floor(amount / divisor) % 1000;
    if (group === 0) continue;
    const lastTwo = group % 100;
    const last = group % 10;
    if (group >= 100) words.push(hundreds[Math.floor(group / 100)]);
    if (lastTwo >= 10 && lastTwo <= 19) words.push(teens[lastTwo - 10]);
    else {
      if (lastTwo >= 20) words.push(tens[Math.floor(lastTwo / 10)]);
      if (last > 0) words.push(feminine && last <= 2 ? ["", "одна", "две"][last] : units[last]);
    }
    if (forms.length) {
      const form = lastTwo >= 11 && lastTwo <= 14 ? 2 : last === 1 ? 0 : last >= 2 && last <= 4 ? 1 : 2;
      words.push(forms[form]);
    }
  }
  const text = `${words.join(" ")} тенге`;
  return text[0].toUpperCase() + text.slice(1);
}

// Обновляет сумму и видимость строки сводки.
function showSummaryAmount(name, amount) {
  document.querySelector(`#${name}-amount`).textContent = formatMoney(amount);
  document.querySelector(`#${name}-row`).hidden = amount === 0;
}

// Пересчитывает итог по введённому курсу.
function updateExchange(payable) {
  const target = exchangeCurrencyInput.value;
  const source = currencyInput.value;
  const rate = parseNumber(exchangeRateInput.value);
  const converted = rate > 0 ? payable / rate : 0;
  const valid = rate > 0 && Number.isFinite(converted);
  document.querySelector("#exchange-rate-label").textContent = `Курс: 1 ${target} в ${source}`;
  document.querySelector("#exchange-result").hidden = !valid;
  document.querySelector("#exchange-status").hidden = valid;
  document.querySelector("#exchange-rate-summary").textContent = valid
    ? `Курс пересчёта: 1 ${target} = ${String(rate).replace(".", ",")} ${source}` : "";
  document.querySelector("#exchange-total").textContent = valid
    ? `${exchangeFormatter.format(converted).replace(/[\u00a0\u202f]/g, " ")} ${target}` : `0,00 ${target}`;
}

// Обновляет суммы позиций, итог и текст для WhatsApp.
function recalculate() {
  let total = 0;
  const priceLabel = `Цена, ${currencyInput.value}`;
  itemPriceLabel.textContent = priceLabel;
  itemList.hidden = items.rows.length === 0;
  emptyItems.hidden = !itemList.hidden;
  priceHeading.textContent = priceLabel;
  for (const row of items.rows) {
    const quantity = parseNumber(row.querySelector(".item-quantity").value);
    const priceInput = row.querySelector(".item-price");
    const price = parseNumber(priceInput.value);
    priceInput.setAttribute("aria-label", priceLabel);
    priceInput.closest("td").dataset.label = priceLabel;
    const amount = safeMoney(quantity * price);
    row.querySelector(".item-amount").textContent = formatMoney(amount);
    total = safeMoney(total + amount);
  }
  const discountRate = parseNumber(discountInput.value);
  const validDiscount = discountRate >= 0 && discountRate <= 100;
  discountInput.setAttribute("aria-invalid", String(!validDiscount));
  document.querySelector("#discount-warning").hidden = validDiscount;
  const discount = validDiscount ? safeMoney(total * (discountRate / 100)) : 0;
  const discounted = safeMoney(total - discount);
  const exportZero = vatModeInput.value === "export-zero";
  const vat = exportZero ? 0 : safeMoney(discounted * (parseNumber(vatInput.value) / 100));
  document.querySelector("#vat-rate-control").hidden = exportZero;
  vatInput.disabled = exportZero;
  subtotalOutput.textContent = formatMoney(total);
  showSummaryAmount("discount", discount);
  showSummaryAmount("discounted", discounted);
  document.querySelector("#discounted-row").hidden = discount === 0;
  showSummaryAmount("vat", vat);
  document.querySelector("#vat-summary-label").textContent = exportZero ? "НДС 0 % (экспортные товары)" : "НДС";
  if (exportZero) document.querySelector("#vat-row").hidden = false;
  const payable = safeMoney(discounted + vat);
  const prepayment = Math.max(0, safeMoney(parseNumber(prepaymentInput.value)));
  totalOutput.textContent = formatMoney(payable);
  const words = currencyInput.value === "₸" ? amountInWords(payable) : "";
  amountInWordsOutput.textContent = words ? `Сумма прописью: ${words}` : "";
  amountInWordsOutput.hidden = !words;
  document.querySelector("#prepayment-label").textContent = `Предоплата, ${currencyInput.value}`;
  prepaymentOutput.textContent = formatMoney(prepayment);
  balanceOutput.textContent = formatMoney(Math.max(0, safeMoney(payable - prepayment)));
  document.querySelector("#payment-summary").hidden = prepayment === 0;
  document.querySelector("#prepayment-warning").hidden = !(prepayment > 0 && prepayment > payable);
  updateExchange(payable);
  document.querySelector("#share-text").value = buildShareText();
}

// Добавляет редактируемую строку в таблицу сметы.
function addItem(focus = true, values = {}) {
  const row = template.content.firstElementChild.cloneNode(true);
  for (const [key, selector] of Object.entries(itemFields)) {
    if (typeof values[key] === "string") row.querySelector(selector).value = values[key];
  }
  items.append(row);
  if (focus) row.querySelector(".item-name").focus();
  if (restoringDraft) return;
  recalculate();
  saveDraft();
}

// Показывает ошибку под полем и связывает её с состоянием поля.
function setFieldError(field, message) {
  document.getElementById(field.id + "-error").textContent = message;
  field.setAttribute("aria-invalid", String(message !== ""));
}

// Очищает только поля позиции, сохраняя общие параметры сметы.
function resetItemFields() {
  itemName.value = "";
  itemQuantity.value = "1";
  itemPrice.value = "";
  for (const field of [itemName, itemQuantity, itemPrice]) setFieldError(field, "");
  itemName.focus();
}

// Проверяет дату по местному календарю без учёта времени суток.
function validateEstimateDate(field) {
  if (field.validity.badInput) return "Введите корректную дату.";
  if (!field.value) return "";
  const today = new Date();
  const todayValue = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  if (Number.isNaN(field.valueAsNumber)) return "Введите корректную дату.";
  if (field.valueAsNumber > todayValue) return "Дата не может быть в будущем.";
  return "";
}

// Проверяет длину названия без пробелов по краям.
function validateItemName(field) {
  const name = field.value.trim();
  if (!name) return "Введите наименование.";
  if (name.length > 120) return "Наименование должно содержать не более 120 символов.";
  return "";
}

// Принимает только целое количество в допустимом диапазоне.
function validateItemQuantity(field) {
  const text = field.value.trim();
  if (!text) return "Введите количество.";
  const quantity = Number(text);
  if (!/^\d+$/.test(text) || Number.isNaN(quantity) || !Number.isInteger(quantity) ||
      quantity < 1 || quantity > 100000) {
    return "Введите целое число от 1 до 100 000.";
  }
  return "";
}

// Проверяет запись цены до округления и отдельно объясняет ошибку с запятой.
function validateItemPrice(field) {
  const text = field.value.trim();
  if (!text) return "Введите цену.";
  if (text.includes(",")) return "Введите число через точку, например 15000";
  const price = Number(text);
  if (!/^[-+]{0,1}(\d+(\.\d*){0,1}|\.\d+)$/.test(text) || Number.isNaN(price) || !Number.isFinite(price)) {
    return "Введите корректную цену.";
  }
  if (price <= 0) return "Цена должна быть больше нуля.";
  if (price > 100000000) return "Цена не должна превышать 100 000 000.";
  return "";
}

// Считает все символы так же, как счётчик под комментарием.
function validateComment(field) {
  if (field.value.length > field.maxLength) return "Комментарий должен содержать не более 200 символов.";
  return "";
}

const itemValidators = new Map([
  [dateInput, validateEstimateDate],
  [itemName, validateItemName],
  [itemQuantity, validateItemQuantity],
  [itemPrice, validateItemPrice],
  [draftFields.comment, validateComment]
]);

// Обновляет только уже показанную ошибку изменённого поля.
function recheckItemField(event) {
  const field = event.currentTarget;
  if (field.getAttribute("aria-invalid") !== "true") return;
  const validate = itemValidators.get(field);
  setFieldError(field, validate(field));
}

// Показывает все ошибки и возвращает первое неверное поле в порядке страницы.
function validateItemForm() {
  let firstInvalidField = null;
  for (const [field, validate] of itemValidators) {
    const message = validate(field);
    setFieldError(field, message);
    if (message && firstInvalidField === null) firstInvalidField = field;
  }
  return firstInvalidField;
}

// Добавляет ровно одну позицию после успешной проверки всей формы.
function submitItem(event) {
  event.preventDefault();
  const firstInvalidField = validateItemForm();
  if (firstInvalidField !== null) {
    firstInvalidField.focus();
  } else {
    addItem(false, {
      name: itemName.value.trim(),
      quantity: itemQuantity.value.trim(),
      price: itemPrice.value.trim(),
      unit: "шт"
    });
    resetItemFields();
  }
}

itemForm.addEventListener("submit", submitItem);
for (const field of itemValidators.keys()) {
  field.addEventListener("input", recheckItemField);
  field.addEventListener("change", recheckItemField);
}
discountInput.addEventListener("input", recalculate);
vatInput.addEventListener("input", recalculate);
vatModeInput.addEventListener("change", recalculate);
prepaymentInput.addEventListener("input", recalculate);
// Сбрасывает курс после смены валюты пересчёта.
exchangeCurrencyInput.addEventListener("change", () => {
  exchangeRateInput.value = "";
  recalculate();
});
exchangeRateInput.addEventListener("input", recalculate);
// Обновляет подписи и расчёты в выбранной валюте.
currencyInput.addEventListener("change", () => {
  exchangeRateInput.value = "";
  recalculate();
});
items.addEventListener("input", recalculate);
// Удаляет выбранную позицию и возвращает фокус в список.
items.addEventListener("click", (event) => {
  const button = event.target.closest(".remove-button");
  if (!button) return;
  const row = button.closest("tr");
  const nextRow = row.nextElementSibling || row.previousElementSibling;
  row.remove();
  recalculate();
  saveDraft();
  if (nextRow) nextRow.querySelector(".item-name").focus();
  else itemName.focus();
});
// Возвращает фокус к форме добавления по Enter в конце таблицы.
items.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.isComposing || event.repeat) return;
  if (!event.target.matches("input")) return;
  if (event.target.closest("tr") !== items.lastElementChild) return;
  event.preventDefault();
  itemName.focus();
});

// Устанавливает текущую дату в местном часовом поясе.
function setToday() {
  const today = new Date();
  dateInput.value = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

// Сохраняет черновик в браузере.
function saveDraft() {
  if (restoringDraft) return;
  try {
    const fields = Object.fromEntries(Object.entries(draftFields).map(([key, field]) => [key, field.value]));
    const positions = Array.from(items.rows, row => Object.fromEntries(
      Object.entries(itemFields).map(([key, selector]) => [key, row.querySelector(selector).value])
    ));
    localStorage.setItem(draftKey, JSON.stringify({ version: 1, fields, positions }));
    document.querySelector("#storage-status").textContent = "";
  } catch {
    document.querySelector("#storage-status").textContent = "Не удалось сохранить черновик в браузере. Не закрывайте страницу, пока не сохраните смету в PDF или не скопируете текст.";
  }
}

// Проверяет данные сохранённой сметы и восстанавливает её поля.
function restoreDraft() {
  try {
    const saved = JSON.parse(localStorage.getItem(draftKey));
    if (!saved || saved.version !== 1 || !saved.fields || !Array.isArray(saved.positions)) return false;
    // Дополняем старые черновики недостающими полями.
    if (saved.fields.prepayment === undefined) saved.fields.prepayment = "0";
    if (saved.fields.vatMode === undefined) saved.fields.vatMode = "manual";
    if (saved.fields.exchangeCurrency === undefined) saved.fields.exchangeCurrency = "USD";
    if (saved.fields.exchangeRate === undefined) saved.fields.exchangeRate = "";
    if (!Object.keys(draftFields).every(key => typeof saved.fields[key] === "string")) return false;
    if (!["manual", "export-zero"].includes(saved.fields.vatMode)) return false;
    if (!["USD", "MUR", "CNY"].includes(saved.fields.exchangeCurrency)) return false;
    if (!["₸", "₽", "$", "€"].includes(saved.fields.currency)) return false;
    if (!saved.positions.every(row => row && Object.keys(itemFields).every(key => typeof row[key] === "string") && ["шт", "час", "услуга"].includes(row.unit))) return false;
    for (const [key, field] of Object.entries(draftFields)) field.value = saved.fields[key];
    for (const position of saved.positions) addItem(false, position);
    return true;
  } catch {
    return false;
  }
}

if (!restoreDraft()) {
  setToday();
}
updateCommentCount();
restoringDraft = false;
recalculate();

for (const eventName of ["input", "change"]) {
  // Сохраняет изменения полей сметы.
  document.addEventListener(eventName, event => {
    if (event.target.matches(".details-grid input, #comment")) recalculate();
    if (event.target.matches(".details-grid input, .adjustments input, .adjustments select, .exchange-controls input, .exchange-controls select, #items input, #items select, #comment, #prepayment")) saveDraft();
  });
}

// Сбрасывает сообщение о предыдущем копировании.
function clearCopyFeedback() {
  copyAttempt++;
  clearTimeout(copyTimer);
  document.querySelector("#copy-status").textContent = "";
}

// Создаёт новую смету после подтверждения.
document.querySelector("#new-estimate").addEventListener("click", () => {
  if (!window.confirm("Создать новую смету? Текущий черновик будет очищен.")) return;
  const number = draftFields.number.value.trim();
  const match = number.match(/^(.*?)(\d+)$/);
  const nextNumber = match ? match[1] + String(BigInt(match[2]) + 1n).padStart(match[2].length, "0") : "1";
  restoringDraft = true;
  for (const field of Object.values(draftFields)) field.value = "";
  draftFields.number.value = nextNumber;
  discountInput.value = "0";
  vatInput.value = "0";
  vatModeInput.value = "manual";
  prepaymentInput.value = "0";
  currencyInput.value = "₸";
  exchangeCurrencyInput.value = "USD";
  setToday();
  items.replaceChildren();
  document.querySelectorAll(".print-value").forEach(copy => copy.remove());
  document.querySelector("#print-title").textContent = "";
  document.querySelector("#print-comment").textContent = "";
  clearCopyFeedback();
  setFieldError(dateInput, "");
  setFieldError(draftFields.comment, "");
  resetItemFields();
  updateCommentCount();
  restoringDraft = false;
  recalculate();
  saveDraft();
});

// Собирает текст сметы для WhatsApp.
function buildShareText() {
  const date = dateInput.value ? dateInput.value.split("-").reverse().join(".") : "—";
  const lines = [`Смета № ${draftFields.number.value.trim() || "—"} от ${date}`];
  if (draftFields.sender.value.trim()) lines.push(`От кого: ${draftFields.sender.value.trim()}`);
  if (draftFields.recipient.value.trim()) lines.push(`Для кого: ${draftFields.recipient.value.trim()}`);
  lines.push("");
  for (const row of items.rows) {
    const name = row.querySelector(".item-name").value.trim() || "Без наименования";
    const quantity = parseNumber(row.querySelector(".item-quantity").value);
    const unit = row.querySelector(".item-unit").value;
    const price = parseNumber(row.querySelector(".item-price").value);
    const amount = row.querySelector(".item-amount").textContent;
    lines.push(`• ${name} — ${quantity} ${unit} × ${formatUnitPrice(price)} = ${amount}`);
  }
  lines.push("", `Сумма: ${subtotalOutput.textContent}`);
  for (const [key, label] of [["discount", "Скидка"], ["discounted", "Сумма со скидкой"], ["vat", document.querySelector("#vat-summary-label").textContent]]) {
    if (!document.querySelector(`#${key}-row`).hidden) lines.push(`${label}: ${document.querySelector(`#${key}-amount`).textContent}`);
  }
  lines.push(`Итого к оплате: ${totalOutput.textContent}`);
  if (!amountInWordsOutput.hidden) lines.push(amountInWordsOutput.textContent);
  if (!document.querySelector("#payment-summary").hidden) {
    lines.push(`Предоплата: ${prepaymentOutput.textContent}`, `Остаток к оплате: ${balanceOutput.textContent}`);
  }
  if (!document.querySelector("#exchange-result").hidden) {
    lines.push(document.querySelector("#exchange-rate-summary").textContent,
      `Итого в другой валюте: ${document.querySelector("#exchange-total").textContent}`);
  }
  if (draftFields.comment.value.trim()) lines.push("", draftFields.comment.value.trim());
  return lines.join("\n");
}

// Копирует смету или выделяет её текст для ручного копирования.
document.querySelector("#copy-whatsapp").addEventListener("click", async () => {
  clearCopyFeedback();
  const attempt = copyAttempt;
  recalculate();
  const text = document.querySelector("#share-text").value;
  try {
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") throw new Error("Clipboard unavailable");
    await navigator.clipboard.writeText(text);
    if (attempt !== copyAttempt) return;
    document.querySelector("#copy-status").textContent = "Скопировано ✓";
    copyTimer = setTimeout(() => { document.querySelector("#copy-status").textContent = ""; }, 2000);
  } catch {
    if (attempt !== copyAttempt) return;
    const field = document.querySelector("#share-text");
    document.querySelector("#copy-status").textContent = "Текст выделен. Скопируйте его вручную.";
    field.value = text;
    field.focus();
    field.select();
  }
});

// Готовит текстовые значения для печати и PDF.
function preparePrint() {
  recalculate();
  const number = document.querySelector('[name="estimate-number"]').value.trim();
  const date = dateInput.value ? dateInput.value.split("-").reverse().join(".") : "—";
  document.querySelector("#print-title").textContent = `Смета № ${number || "—"} от ${date}`;

  // На бумаге длинные значения переносятся на новую строку.
  for (const field of document.querySelectorAll(".details-grid input, #items input, #items select")) {
    let value = field.value;
    if (field === dateInput) value = date;
    if (field.matches(".item-price")) value = formatUnitPrice(parseNumber(value));
    if (field.matches(".item-quantity")) value = String(parseNumber(value));
    let copy = field.nextElementSibling;
    if (!copy || !copy.classList.contains("print-value")) {
      copy = document.createElement("span");
      copy.className = "print-value";
      copy.setAttribute("aria-hidden", "true");
      field.after(copy);
    }
    copy.textContent = value;
  }
  document.querySelector("#print-comment").textContent = document.querySelector("#comment").value;
}

// Открывает диалог печати для сохранения PDF.
document.querySelector("#save-pdf").addEventListener("click", () => {
  preparePrint();
  window.print();
});
window.addEventListener("beforeprint", preparePrint);
