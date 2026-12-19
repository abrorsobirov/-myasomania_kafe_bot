// Starting menu, taken from the cafe's menu board and paper menu.
// After the first change in the admin panel, the menu lives in storage
// and this file is no longer used.

const n = (ru, uz, en) => ({ ru, uz, en });

// unit: g100 = price per 100 g, pc = per piece, portion, l = 1 litre pot, order = whole order
export const DEFAULT_CATEGORIES = [
  { id: 'grill', icon: 'grill', name: n('Мангал', 'Mangal', "Grill") },
  { id: 'plov', icon: 'plov', name: n('Плов на заказ', 'Buyurtma osh', "Plov to order") },
  { id: 'mains', icon: 'mains', name: n('Вторые блюда', 'Quyuq taomlar', "Main courses") },
  { id: 'soups', icon: 'soup', name: n('Первые блюда', 'Suyuq taomlar', "Soups") },
  { id: 'bakery', icon: 'bakery', name: n('Выпечка', 'Pishiriqlar', "Bakery") },
  { id: 'salads', icon: 'salad', name: n('Салаты и десерты', 'Salatlar va desertlar', "Salads & desserts") },
  { id: 'sides', icon: 'sides', name: n('Гарниры и соусы', 'Garnir va souslar', "Sides & sauces") },
  { id: 'tea', icon: 'tea', name: n('Чай · 1 л', 'Choy · 1 l', "Tea · 1 L") },
];

const PREORDER = n('Готовим под заказ · 25–35 минут', 'Buyurtmaga tayyorlanadi · 25–35 daqiqa', "Cooked to order · 25–35 min");
const PLOV_DESC = n('Из риса «Лазер». 1 кг риса — 3 кг плова. Предупредите заранее.', '«Lazer» guruchidan. 1 kg guruch — 3 kg osh. Oldindan buyurtma bering.', "Made with “Lazer” rice. 1 kg of rice makes 3 kg of plov. Please order in advance.");

let i = 0;
const item = (cat, id, name, price, unit, extra = {}) => ({
  id,
  cat,
  name,
  desc: extra.desc || null,
  price,
  unit,
  weight: extra.weight || '',
  preorder: Boolean(extra.preorder),
  popular: Boolean(extra.popular),
  available: true,
  image: null,
  video: null,
  order: i++,
});

export const DEFAULT_ITEMS = [
  // Мангал
  item('grill', 'lyulya-chicken', n('Люля из курицы', 'Tovuq lyulya-kabob', "Chicken lula kebab"), 130, 'g100', { popular: true }),
  item('grill', 'shashlik-breast', n('Шашлык из грудки', "Tovuq to'shidan shashlik", "Chicken breast shashlik"), 130, 'g100'),
  item('grill', 'wings', n('Крылья на мангале', 'Mangalda qanotchalar', "Grilled chicken wings"), 100, 'g100'),
  item('grill', 'lyulya-beef', n('Люля из говядины', "Mol go'shtidan lyulya", "Beef lula kebab"), 150, 'g100', { popular: true }),
  item('grill', 'shashlik-beef', n('Шашлык из говядины', "Mol go'shtidan shashlik", "Beef shashlik"), 230, 'g100', { preorder: true, desc: PREORDER }),
  item('grill', 'steak-beef', n('Стейк из говядины', "Mol go'shtidan steyk", "Beef steak"), 230, 'g100', { preorder: true, desc: PREORDER }),
  item('grill', 'lyulya-lamb', n('Люля из баранины', "Qo'y go'shtidan lyulya", "Lamb lula kebab"), 210, 'g100'),
  item('grill', 'lamb-rack', n('Корейка ягнёнка', "Qo'zichoq qovurg'asi", "Rack of lamb"), 300, 'g100', { preorder: true, desc: PREORDER }),
  item('grill', 'shashlik-lamb', n('Шашлык из баранины', "Qo'y go'shtidan shashlik", "Lamb shashlik"), 300, 'g100', { preorder: true, desc: PREORDER, popular: true }),

  // Плов на заказ
  item('plov', 'plov-beef-veg', n('Плов из говядины на растительном масле', "Mol go'shtli osh, o'simlik yog'ida", "Beef plov with vegetable oil"), 2200, 'order', { desc: PLOV_DESC, weight: '3 кг' }),
  item('plov', 'plov-beef-kurdyuk', n('Плов из говядины на курдючном масле', "Mol go'shtli osh, dumba yog'ida", "Beef plov with tail fat"), 2600, 'order', { desc: PLOV_DESC, weight: '3 кг', popular: true }),
  item('plov', 'plov-lamb-kurdyuk', n('Плов из баранины на курдючном масле', "Qo'y go'shtli osh, dumba yog'ida", "Lamb plov with tail fat"), 3000, 'order', { desc: PLOV_DESC, weight: '3 кг' }),

  // Вторые блюда
  item('mains', 'plov', n('Плов узбекский', "O'zbek oshi", "Uzbek plov"), 310, 'portion', { weight: '300 г', popular: true }),
  item('mains', 'kazan-kebab', n('Казан кебаб', 'Qozon kabob', "Kazan kebab"), 400, 'portion', { weight: '300 г' }),
  item('mains', 'fried-lagman', n('Лагман жареный', "Qovurilgan lag'mon", "Fried lagman"), 310, 'portion', { weight: '300 г' }),
  item('mains', 'cutlet', n('Котлета с картошкой', 'Kartoshkali kotlet', "Cutlet with potatoes"), 310, 'portion', { weight: '300 г' }),
  item('mains', 'manti', n('Манты из говядины', "Mol go'shtli manti", "Beef manti"), 70, 'pc'),
  item('mains', 'lyulya-beef-pc', n('Люля из говядины', "Mol go'shtidan lyulya", "Beef lula kebab"), 200, 'pc'),
  item('mains', 'lyulya-chicken-pc', n('Люля из курицы', 'Tovuq lyulya-kabob', "Chicken lula kebab"), 180, 'pc'),

  // Первые блюда
  item('soups', 'shurpa-beef', n('Шурпа с говядиной', "Mol go'shtli sho'rva", "Beef shurpa"), 310, 'portion', { weight: '400 г' }),
  item('soups', 'shurpa-lamb', n('Шурпа с бараниной', "Qo'y go'shtli sho'rva", "Lamb shurpa"), 370, 'portion', { weight: '400 г', popular: true }),
  item('soups', 'lagman', n('Лагман', "Lag'mon", "Lagman"), 310, 'portion', { weight: '400 г', popular: true }),
  item('soups', 'mastava', n('Мастава', 'Mastava', "Mastava"), 310, 'portion', { weight: '400 г' }),
  item('soups', 'chicken-soup', n('Куриный суп', "Tovuq sho'rva", "Chicken soup"), 260, 'portion', { weight: '400 г' }),
  item('soups', 'borsch', n('Борщ', 'Borsh', "Borscht"), 260, 'portion', { weight: '400 г' }),
  item('soups', 'pelmeni', n('Пельмени', 'Pelmen', "Pelmeni"), 310, 'portion', { weight: '350 г' }),
  item('soups', 'chuchvara', n('Чучвара', 'Chuchvara', "Chuchvara"), 310, 'portion', { weight: '400 г' }),

  // Выпечка
  item('bakery', 'samsa-chicken', n('Самса с курицей', 'Tovuqli somsa', "Chicken samsa"), 100, 'pc'),
  item('bakery', 'samsa-beef', n('Самса с говядиной', "Mol go'shtli somsa", "Beef samsa"), 130, 'pc', { popular: true }),
  item('bakery', 'samsa-lamb', n('Самса с бараниной', "Qo'y go'shtli somsa", "Lamb samsa"), 150, 'pc'),
  item('bakery', 'lepeshka', n('Лепёшка тандырная', 'Tandir non', "Tandoor flatbread"), 60, 'pc'),
  item('bakery', 'cheburek', n('Чебурек с говядиной', "Mol go'shtli cheburek", "Beef cheburek"), 100, 'pc'),
  item('bakery', 'meat-lepeshka', n('Лепёшка с мясом', "Go'shtli non", "Meat flatbread"), 200, 'pc'),

  // Салаты и десерты
  item('salads', 'salad-vitamin', n('Салат витаминный', 'Vitaminli salat', "Vitamin salad"), 100, 'portion'),
  item('salads', 'salad-fresh', n('Салат из свежих овощей', 'Yangi sabzavotli salat', "Fresh vegetable salad"), 150, 'portion', { weight: '150 г' }),
  item('salads', 'cheesecake', n('Чизкейк домашний', 'Uy chizkeyki', "Homemade cheesecake"), 150, 'pc'),
  item('salads', 'pakhlava', n('Пахлава домашняя', 'Uy paxlavasi', "Homemade baklava"), 120, 'g100'),

  // Гарниры и соусы
  item('sides', 'potato', n('Картошка по-деревенски', 'Qishloqcha kartoshka', "Country-style potatoes"), 70, 'g100'),
  item('sides', 'sauce-garlic', n('Соус белый чесночный', 'Oq sarimsoqli sous', "White garlic sauce"), 50, 'pc', { weight: '80 г' }),
  item('sides', 'sauce-tomato', n('Соус томатный острый', 'Achchiq pomidor sousi', "Spicy tomato sauce"), 50, 'pc', { weight: '80 г' }),
  item('sides', 'adjika', n('Аджика домашняя', 'Uy adjikasi', "Homemade adjika"), 100, 'pc', { weight: '80 г' }),

  // Чай
  item('tea', 'milk-oolong', n('Молочный улун', 'Sutli ulun', "Milk oolong"), 150, 'l'),
  item('tea', 'black-tea', n('Чёрный классический', 'Klassik qora choy', "Classic black tea"), 100, 'l'),
  item('tea', 'black-thyme', n('Чёрный с чабрецом', 'Kakkuotli qora choy', "Black tea with thyme"), 150, 'l'),
  item('tea', 'black-bergamot', n('Чёрный с бергамотом', 'Bergamotli qora choy', "Black tea with bergamot"), 150, 'l'),
  item('tea', 'green-tea', n('Зелёный классический', "Klassik ko'k choy", "Classic green tea"), 100, 'l'),
];

export const DEFAULT_SETTINGS = {
  cafeName: 'Мясомания №1',
  cafePhone: '+7 (962) 185-74-04',
  cafeAddress: '',
  cafeLat: null,
  cafeLng: null,
  timezone: 'Europe/Moscow',
  workFrom: '10:00',
  workTo: '22:00',
  acceptOrders: true, // master switch: false = cafe closed for orders
  delivery: true,
  pickup: true,
  deliveryFee: 300,
  deliveryRadiusKm: 10,
  freeDeliveryFrom: 0, // 0 = never free
  minOrder: 0,
  payCash: true,
  paySbp: true,
  sbpPhone: '+7 (962) 185-74-04',
  sbpBank: '',
  sbpName: '',
  heroVideo: '', // video shown at the top of the menu
};

export function defaultMenu() {
  return {
    categories: structuredClone(DEFAULT_CATEGORIES),
    items: structuredClone(DEFAULT_ITEMS),
  };
}
