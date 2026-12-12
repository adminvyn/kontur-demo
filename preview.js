async function getPublicPreview() {
  const response = await fetch('./demo.json');
  if (!response.ok) throw new Error('Демонстрационное расписание пока недоступно.');
  const settings = await response.json();
  const date = new Intl.DateTimeFormat('sv-SE', {dateStyle:'short',timeZone:settings.timezone});
  const time = new Intl.DateTimeFormat('sv-SE', {hour:'2-digit',minute:'2-digit',timeZone:settings.timezone});
  const now = new Date();
  const today = date.format(now);
  const localClock = time.format(now);
  const slots = [];
  for (let offset=0; offset<14; offset++) {
    const instant = new Date(today + 'T12:00:00Z');
    instant.setUTCDate(instant.getUTCDate() + offset);
    if (!settings.days.includes((instant.getUTCDay()+6)%7)) continue;
    const day = instant.toISOString().slice(0,10);
    for (const hour of [...settings.hours].sort()) {
      if (day > today || hour > localClock) slots.push({id:day+'T'+hour,day,time:hour});
    }
  }
  const first = slots[0];
  const shownDate = new Intl.DateTimeFormat('ru', {day:'2-digit', month:'2-digit', year:'numeric',timeZone:'UTC'});
  const bookingExample = first ? {
    service:settings.services[0].name, day:first.day, time:first.time, slot:first.id,
    when:shownDate.format(new Date(first.day)) + ' в ' + first.time,
  } : null;
  const messageExample = bookingExample ? [
    'Новая запись №101 · ' + settings.name,
    'Осмотр: ' + bookingExample.when,
    'Услуга: ' + bookingExample.service,
    'Клиент: Алексей (пример)',
    'Телефон: +7 000 000-00-00',
    'Автомобиль: Kia Rio, вмятина двери',
  ].join('\n') : '';
  return {settings,slots,demo:true,vkConnected:false,bookingExample,messageExample};
}
