export const bookingUrl = "https://dikidi.net/1645695";
export const studioAddress = "Путилково, ул. Тамаровича, 1";
export const mapUrl = "https://yandex.ru/maps/?text=" + encodeURIComponent(studioAddress);

export const services = [
  { id: "manicure", name: "Маникюр", text: "Чистая форма, укрепление гелем и оттенок, который хочется носить каждый день.", detail: "Любовь и Вера" },
  { id: "pedicure", name: "Педикюр", text: "SMART-педикюр с обработкой стоп и покрытием или фруктовый уход.", detail: "Любовь" },
  { id: "design", name: "Дизайн и наращивание", text: "Френч, необычные детали, объёмный дизайн и длина по вашему вкусу.", detail: "Вера" },
];

export const galleryExamples = [
  { id: "5824", title: "Вишнёвый глянец", category: "Длина" },
  { id: "5827", title: "Жемчужное сияние", category: "Покрытие" },
  { id: "5833", title: "Графичный френч", category: "Дизайн" },
  { id: "5821", title: "Пастельные детали", category: "Дизайн" },
  { id: "5823", title: "Чёрный глянец", category: "Покрытие" },
  { id: "5831", title: "Серебряный хром", category: "Длина" },
  { id: "5832", title: "Акцентный френч", category: "Дизайн" },
  { id: "5822", title: "Цвет и узоры", category: "Дизайн" },
  { id: "5826", title: "Лаймовый акцент", category: "Длина" },
];

export const requestStates: Record<string, string> = {
  new: "Получено", answered: "Есть ответ", closed: "Закрыто",
};
export const reviewStates: Record<string, string> = {
  pending: "На модерации", published: "Опубликован", hidden: "Скрыт",
};
