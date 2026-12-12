const form = document.querySelector('#booking-form');
const service = form.elements.service;
const day = form.elements.day;
const time = form.elements.slot;
const submit = form.querySelector('button');
const result = document.querySelector('#result');
let slots = [];
const option = (text, value) => new Option(text, value);

function times(selected) {
  const available = slots.filter(item => item.day === day.value);
  time.replaceChildren(option('Выберите время', ''), ...available.map(item => option(item.time, item.id)));
  if (available.some(item => item.id === selected)) time.value = selected;
  submit.disabled = !available.length;
}
day.addEventListener('change', () => times());
function formatHours(days, hours) {
  if (!days.length || !hours.length) return 'График пока не указан';
  const names = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  function group(values) {
    return [...new Set(values)].sort((a,b) => a-b).reduce((ranges, item) => {
      const current = ranges.at(-1);
      if (current && item === current[1] + 1) current[1] = item;
      else ranges.push([item, item]);
      return ranges;
    }, []);
  }
  const time = hour => String(hour).padStart(2, '0') + ':00';
  const weekdays = group(days).map(([first, last]) => first === last ? names[first] : names[first] + '–' + names[last]).join(', ');
  const intervals = group(hours.map(hour => Number(hour.slice(0, 2)))).map(([first, last]) => time(first) + '–' + time(last + 1)).join(', ');
  return weekdays + ', ' + intervals;
}

function renderVisit(settings, available, demo) {
  const section = document.querySelector('#visit');
  const nav = document.querySelector('#visit-link');
  const address = settings.address.trim();
  const example = !address && demo;
  section.hidden = nav.hidden = !address && !example;
  if (section.hidden) return;
  const label = document.querySelector('#visit-address');
  label.textContent = address || 'Пример точки на карте';
  document.querySelector('#visit-example').hidden = !example;
  document.querySelector('#visit-hours').textContent = formatHours(settings.days, settings.hours);
  const next = available[0];
  const format = new Intl.DateTimeFormat('ru', {day:'numeric', month:'long', weekday:'long', timeZone:'UTC'});
  document.querySelector('#visit-next').textContent = next
    ? format.format(new Date(next.day)) + ', ' + next.time : 'Свободных часов на ближайшие две недели пока нет';
  const point = '50.145213,53.212666';
  const widget = new URL('https://yandex.ru/map-widget/v1/');
  const map = new URL('https://yandex.ru/maps/');
  const route = new URL(map);
  route.searchParams.set('mode', 'routes');
  route.searchParams.set('rtt', 'auto');
  if (example) {
    widget.search = new URLSearchParams({ll:point, pt:point + ',pm2rdm', z:16}).toString();
    map.search = widget.search;
    route.searchParams.set('rtext', '~53.212666,50.145213');
  } else {
    widget.search = new URLSearchParams({text:address, z:16}).toString();
    map.searchParams.set('text', address);
    route.searchParams.set('rtext', '~' + address);
  }
  const iframe = document.querySelector('#visit-map');
  if (iframe.getAttribute('src') !== widget.href) iframe.src = widget.href;
  document.querySelector('#visit-map-link').href = map.href;
  document.querySelector('#visit-route').href = route.href;
}

async function render() {
  const {settings, slots: available, demo, vkConnected, messageExample, bookingExample} = await getPublicPreview();
  const selections = {day: day.value, time: time.value, service: service.value};
  slots = available;
  renderVisit(settings, available, demo);
  document.title = settings.name + ' — кузовная мастерская';
  for (const [id, value] of Object.entries({brand: settings.name, 'footer-brand': settings.name,
    intro: settings.intro, address: settings.address})) {
    document.getElementById(id).textContent = value;
  }
  const matchedPair = !settings.hero || ['./hero.webp', './toyota-after.webp'].includes(settings.hero);
  const hero = document.querySelector('#hero');
  const source = matchedPair ? './toyota-after.webp' : settings.hero;
  if (hero.getAttribute('src') !== source) hero.src = source;
  hero.alt = matchedPair ? 'Toyota Camry до и после кузовного ремонта, вид сбоку' : 'Автомобиль в кузовной мастерской';
  document.querySelector('#image-note').hidden = !matchedPair;
  const before = document.querySelector('#photo-before');
  before.classList.remove('cycle-photos');
  if (matchedPair) {
    before.src = './toyota-before.webp';
    before.decode().then(() => before.classList.add('cycle-photos')).catch(() => {});
  }
  const logo = document.querySelector('#logo');
  logo.hidden = !settings.logo;
  if (settings.logo) logo.src = settings.logo;
  document.querySelector('.mark').hidden = Boolean(settings.logo);
  document.querySelector('#demo').hidden = !demo;
  document.querySelector('#demo-start').hidden = !demo;
  if (demo && vkConnected) document.querySelector('#demo').textContent = 'Демо · используйте тестовые данные при записи';
  document.querySelector('#for-studio').hidden = !demo;
  document.querySelector('#custom-offer').hidden = !demo;
  document.querySelector('#order-site').hidden = !demo;
  if (bookingExample) {
    for (const [attribute, value] of Object.entries({
      sender: settings.name, message: messageExample, service: bookingExample.service, when: bookingExample.when, hour: bookingExample.time,
    })) {
      document.querySelectorAll('[data-demo-' + attribute + ']').forEach(node => { node.textContent = value; });
    }
    const nextFree = available.find(item => item.day === bookingExample.day && item.id !== bookingExample.slot);
    document.querySelector('[data-demo-free]').hidden = !nextFree;
    if (nextFree) document.querySelector('[data-demo-free-hour]').textContent = nextFree.time;
  }
  const phone = document.querySelector('#phone-link');
  const heroPhone = document.querySelector('#hero-phone');
  const number = settings.phone.trim();
  const digits = number.replace(/\D/g, '');
  const validNumber = /^\+?[0-9 ()-]+$/.test(number) && digits.length >= 10 && digits.length <= 15;
  phone.hidden = !validNumber;
  phone.textContent = number;
  document.querySelector('#phone-unavailable').hidden = validNumber;
  if (validNumber) {
    const dialNumber = digits.length === 11 && digits.startsWith('8') && !number.startsWith('+')
      ? '+7' + digits.slice(1) : (number.startsWith('+') ? '+' : '') + digits;
    phone.href = heroPhone.href = 'tel:' + dialNumber;
    heroPhone.removeAttribute('aria-disabled');
  } else {
    phone.removeAttribute('href');
    heroPhone.removeAttribute('href');
    heroPhone.setAttribute('aria-disabled', 'true');
  }
  service.replaceChildren(...settings.services.map(item => option(item.name, item.name)));
  if (settings.services.some(item => item.name === selections.service)) service.value = selections.service;
  document.querySelector('#service-list').replaceChildren(...settings.services.map(item => {
    const card = document.createElement('article');
    const title = document.createElement('h3');
    const description = document.createElement('p');
    const link = document.createElement('a');
    title.textContent = item.name;
    description.textContent = item.description;
    link.textContent = '↗';
    link.setAttribute('aria-label', 'Выбрать услугу «' + item.name + '»');
    link.href = '#booking';
    link.addEventListener('click', () => { service.value = item.name; });
    card.append(title, description, link);
    if (item.price?.trim()) {
      const price = document.createElement('span');
      price.className = 'service-price';
      price.textContent = item.price.trim();
      card.append(price);
    }
    return card;
  }));
  document.querySelector('#gallery').hidden = !settings.gallery.length;
  document.querySelector('#photos').replaceChildren(...settings.gallery.map(item => {
    const figure = document.createElement('figure');
    const image = new Image();
    const caption = document.createElement('figcaption');
    image.src = item.url;
    image.alt = item.caption;
    image.loading = 'lazy';
    caption.textContent = item.caption;
    figure.append(image, caption);
    return figure;
  }));
  const days = [...new Set(slots.map(item => item.day))];
  const format = new Intl.DateTimeFormat('ru', {day:'numeric', month:'long', weekday:'short', timeZone:'UTC'});
  day.replaceChildren(...days.map(value => option(format.format(new Date(value)), value)));
  if (!days.length) {
    day.append(option('Свободных дат пока нет', ''));
    result.textContent = 'Свободного времени на ближайшие две недели пока нет.';
  }
  if (days.includes(selections.day)) day.value = selections.day;
  times(selections.time);
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const slot = slots.find(item => item.id === time.value);
  if (!slot) return;
  const date = new Intl.DateTimeFormat('ru', {day:'numeric', month:'long', timeZone:'UTC'});
  result.textContent = 'Пример подтверждения: ' + service.value + ' · ' + date.format(new Date(slot.day)) +
    ' в ' + slot.time + '. Это демо, запись и уведомление не отправлены.';
});
render().catch(error => { result.textContent = error.message; });
