// Starting menu, taken from the cafe's menu board and paper menu.
// After the first change in the admin panel, the menu lives in storage
// and this file is no longer used.

const n = (ru, uz, en) => ({ ru, uz, en });

// unit: g100 = price per 100 g, pc = per piece, portion, l = 1 litre pot, order = whole order
export const DEFAULT_CATEGORIES = [
  { id: 'kebabs', icon: 'grill', name: n('Шашлык и люля', 'Kaboblar', "Kebabs") },
  { id: 'grill', icon: 'grill', name: n('Мангал', 'Mangal', "Grill") },
  { id: 'shawarma', icon: 'wrap', name: n('Шаурма', 'Shaurma', "Shawarma") },
  { id: 'lula-wrap', icon: 'wrap', name: n('Люля-кебаб в лаваше', 'Lavashda lyulya-kabob', "Lula kebab in lavash") },
  { id: 'burgers', icon: 'burger', name: n('Бургеры', 'Burgerlar', "Burgers") },
  { id: 'hotdogs', icon: 'hotdog', name: n('Хот-доги', 'Hot-doglar', "Hot dogs") },
  { id: 'snacks', icon: 'sides', name: n('Снеки', 'Sneklar', "Snacks") },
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


// Ingredients (ru, uz, en) used to build dish descriptions
const ING = {
  chicken: ['кура гриль', 'gril tovuq', 'grilled chicken'],
  chickenBig: ['кура гриль (увеличенная порция мяса)', "gril tovuq (go'sht ko'proq)", 'grilled chicken (extra meat)'],
  white: ['белый соус', 'oq sous', 'white sauce'],
  red: ['красный соус', 'qizil sous', 'red sauce'],
  bbq: ['соус барбекю', 'barbekyu sousi', 'BBQ sauce'],
  tomato: ['свежий помидор', 'yangi pomidor', 'fresh tomato'],
  cucumber: ['свежий огурец', 'yangi bodring', 'fresh cucumber'],
  cabbage: ['пекинская капуста', 'pekin karami', 'Chinese cabbage'],
  carrot: ['морковь по-корейски', 'koreyscha sabzi', 'Korean-style carrot'],
  jalapeno: ['халапеньо', 'xalapenyo', 'jalapeño'],
  cheese: ['сыр', 'pishloq', 'cheese'],
  doubleCheese: ['двойной сыр', 'ikki qavat pishloq', 'double cheese'],
  potato: ['картофель по-деревенски', 'qishloqcha kartoshka', 'country-style potatoes'],
  fries: ['картофель фри', 'kartoshka fri', 'French fries'],
  bun: ['булочка', 'bulochka', 'bun'],
  beefPatty: ['котлета из говядины', "mol go'shti kotleti", 'beef patty'],
  doublePatty: ['двойная котлета из говядины', "ikkita mol go'shti kotleti", 'double beef patty'],
  chickenPatty: ['куриная котлета', 'tovuq kotleti', 'chicken patty'],
  iceberg: ['салат айсберг', 'aysberg salati', 'iceberg lettuce'],
  signature: ['фирменный соус', 'firma sousi', 'signature sauce'],
  sausage: ['телячья сосиска', "buzoq go'shti sosiskasi", 'veal sausage'],
  lettuce: ['салат', 'salat bargi', 'lettuce'],
  onion: ['жареный лук', 'qovurilgan piyoz', 'fried onion'],
  hot: ['острый соус', 'achchiq sous', 'hot sauce'],
};
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const comp = (...keys) => n(...[0, 1, 2].map((l) => cap(keys.map((k) => ING[k][l]).join(', ')) + '.'));
const SHAWARMA = ['chicken', 'white', 'red', 'tomato', 'cucumber', 'cabbage', 'carrot'];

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
  image: extra.image || null,
  video: null,
  order: i++,
});

export const DEFAULT_ITEMS = [
  // Мангал
  item('kebabs', 'lyulya-chicken', n('Люля из курицы', 'Tovuq lyulya-kabob', "Chicken lula kebab"), 130, 'g100', { popular: true, image: '/menu/lyulya-chicken.jpg' }),
  item('kebabs', 'shashlik-breast', n('Шашлык из грудки', "Tovuq to'shidan shashlik", "Chicken breast shashlik"), 130, 'g100', { image: '/menu/shashlik-breast.jpg' }),
  item('grill', 'wings', n('Крылья на мангале', 'Mangalda qanotchalar', "Grilled chicken wings"), 100, 'g100', { image: '/menu/wings.jpg' }),
  item('kebabs', 'lyulya-beef', n('Люля из говядины', "Mol go'shtidan lyulya", "Beef lula kebab"), 150, 'g100', { popular: true, image: '/menu/lyulya-beef.jpg' }),
  item('kebabs', 'shashlik-beef', n('Шашлык из говядины', "Mol go'shtidan shashlik", "Beef shashlik"), 230, 'g100', { preorder: true, desc: PREORDER, image: '/menu/shashlik-beef.jpg' }),
  item('grill', 'steak-beef', n('Стейк из говядины', "Mol go'shtidan steyk", "Beef steak"), 230, 'g100', { preorder: true, desc: PREORDER , image: '/menu/steak-beef.jpg' }),
  item('kebabs', 'lyulya-lamb', n('Люля из баранины', "Qo'y go'shtidan lyulya", "Lamb lula kebab"), 210, 'g100', { image: '/menu/lyulya-lamb.jpg' }),
  item('grill', 'lamb-rack', n('Корейка ягнёнка', "Qo'zichoq qovurg'asi", "Rack of lamb"), 300, 'g100', { preorder: true, desc: PREORDER , image: '/menu/lamb-rack.jpg' }),
  item('kebabs', 'shashlik-lamb', n('Шашлык из баранины', "Qo'y go'shtidan shashlik", "Lamb shashlik"), 300, 'g100', { preorder: true, desc: PREORDER, popular: true , image: '/menu/shashlik-lamb.jpg' }),

  // Шаурма
  item('shawarma', 'shawarma-classic', n('Шаурма классическая', 'Klassik shaurma', 'Classic shawarma'), 320, 'pc', { image: '/menu/shawarma.jpg', popular: true, desc: comp(...SHAWARMA) }),
  item('shawarma', 'shawarma-spicy', n('Шаурма острая', 'Achchiq shaurma', 'Spicy shawarma'), 340, 'pc', { image: '/menu/shawarma.jpg', desc: comp(...SHAWARMA, 'jalapeno') }),
  item('shawarma', 'shawarma-cheese', n('Шаурма сырная', 'Pishloqli shaurma', 'Cheese shawarma'), 340, 'pc', { image: '/menu/shawarma.jpg', desc: comp(...SHAWARMA, 'cheese') }),
  item('shawarma', 'shawarma-hearty', n('Шаурма сытная', "To'yimli shaurma", 'Hearty shawarma'), 400, 'pc', { image: '/menu/shawarma.jpg', desc: comp('chickenBig', ...SHAWARMA.slice(1), 'potato') }),
  item('shawarma', 'shawarma-moroccan', n('Шаурма марокканская', 'Marokash shaurmasi', 'Moroccan shawarma'), 350, 'pc', { image: '/menu/shawarma.jpg', desc: comp(...SHAWARMA, 'fries') }),
  item('shawarma', 'shawarma-bbq', n('Шаурма барбекю', 'Barbekyu shaurma', 'BBQ shawarma'), 340, 'pc', { image: '/menu/shawarma.jpg', desc: comp('chicken', 'white', 'bbq', 'tomato', 'cucumber', 'cabbage', 'carrot') }),
  item('shawarma', 'shawarma-mini', n('Шаурма мини', 'Mini shaurma', 'Mini shawarma'), 220, 'pc', { image: '/menu/shawarma.jpg', desc: comp(...SHAWARMA) }),

  // Люля-кебаб в лаваше
  item('lula-wrap', 'lula-wrap-chicken', n('Люля-кебаб в лаваше куриный', 'Lavashda tovuq lyulya-kabob', 'Chicken lula kebab in lavash'), 350, 'pc', { image: '/menu/lula-wrap.jpg' }),
  item('lula-wrap', 'lula-wrap-beef', n('Люля-кебаб в лаваше говяжий', "Lavashda mol go'shtli lyulya-kabob", 'Beef lula kebab in lavash'), 360, 'pc', { image: '/menu/lula-wrap.jpg', popular: true }),

  // Бургеры
  item('burgers', 'cheeseburger', n('Чизбургер', 'Chizburger', 'Cheeseburger'), 320, 'pc', { image: '/menu/burger.jpg', popular: true, desc: comp('bun', 'beefPatty', 'tomato', 'iceberg', 'signature', 'cheese') }),
  item('burgers', 'double-cheeseburger', n('Двойной чизбургер', 'Qo‘sh chizburger', 'Double cheeseburger'), 440, 'pc', { image: '/menu/burger.jpg', desc: comp('bun', 'doublePatty', 'doubleCheese', 'tomato', 'iceberg', 'signature') }),
  item('burgers', 'burger', n('Бургер', 'Burger', 'Burger'), 300, 'pc', { image: '/menu/burger.jpg', desc: comp('bun', 'beefPatty', 'tomato', 'iceberg', 'signature') }),
  item('burgers', 'double-burger', n('Двойной бургер', 'Qo‘sh burger', 'Double burger'), 400, 'pc', { image: '/menu/burger.jpg', desc: comp('bun', 'doublePatty', 'tomato', 'iceberg', 'signature') }),
  item('burgers', 'chickenburger', n('Чикенбургер', 'Chikenburger', 'Chicken burger'), 300, 'pc', { image: '/menu/burger.jpg', desc: comp('bun', 'chickenPatty', 'iceberg', 'signature') }),

  // Хот-доги
  item('hotdogs', 'hotdog-classic', n('Хот-дог традиционный', 'An’anaviy hot-dog', 'Classic hot dog'), 200, 'pc', { image: '/menu/hotdog.jpg', desc: comp('sausage', 'lettuce', 'white', 'red', 'onion') }),
  item('hotdogs', 'hotdog-spicy', n('Хот-дог острый', 'Achchiq hot-dog', 'Spicy hot dog'), 220, 'pc', { image: '/menu/hotdog.jpg', desc: comp('sausage', 'lettuce', 'white', 'red', 'onion', 'jalapeno', 'hot') }),

  // Снеки
  item('snacks', 'fries', n('Картофель фри', 'Kartoshka fri', 'French fries'), 200, 'portion', { image: '/menu/snacks.jpg', weight: '200 г' }),
  item('snacks', 'country-potato', n('Картофель по-деревенски', 'Qishloqcha kartoshka', 'Country-style potatoes'), 200, 'portion', { image: '/menu/snacks.jpg', weight: '200 г' }),
  item('snacks', 'strips-3', n('Стрипсы · 3 шт', 'Stripslar · 3 dona', 'Chicken strips · 3 pcs'), 170, 'portion', { image: '/menu/snacks.jpg' }),
  item('snacks', 'strips-6', n('Стрипсы · 6 шт', 'Stripslar · 6 dona', 'Chicken strips · 6 pcs'), 250, 'portion', { image: '/menu/snacks.jpg' }),
  item('snacks', 'strips-9', n('Стрипсы · 9 шт', 'Stripslar · 9 dona', 'Chicken strips · 9 pcs'), 340, 'portion', { image: '/menu/snacks.jpg', popular: true }),

  // Плов на заказ
  item('plov', 'plov-beef-veg', n('Плов из говядины на растительном масле', "Mol go'shtli osh, o'simlik yog'ida", "Beef plov with vegetable oil"), 2200, 'order', { desc: PLOV_DESC, weight: '3 кг' , image: '/menu/plov-beef-veg.jpg' }),
  item('plov', 'plov-beef-kurdyuk', n('Плов из говядины на курдючном масле', "Mol go'shtli osh, dumba yog'ida", "Beef plov with tail fat"), 2600, 'order', { desc: PLOV_DESC, weight: '3 кг', popular: true, image: '/menu/plov-beef-veg.jpg' }),
  item('plov', 'plov-lamb-kurdyuk', n('Плов из баранины на курдючном масле', "Qo'y go'shtli osh, dumba yog'ida", "Lamb plov with tail fat"), 3000, 'order', { desc: PLOV_DESC, weight: '3 кг', image: '/menu/plov-beef-veg.jpg' }),

  // Вторые блюда
  item('mains', 'plov', n('Плов узбекский', "O'zbek oshi", "Uzbek plov"), 310, 'portion', { weight: '300 г', popular: true , image: '/menu/plov.jpg' }),
  item('mains', 'kazan-kebab', n('Казан кебаб', 'Qozon kabob', "Kazan kebab"), 400, 'portion', { weight: '300 г' , image: '/menu/kazan-kebab.jpg' }),
  item('mains', 'fried-lagman', n('Лагман жареный', "Qovurilgan lag'mon", "Fried lagman"), 310, 'portion', { weight: '300 г' , image: '/menu/fried-lagman.jpg' }),
  item('mains', 'cutlet', n('Котлета с картошкой', 'Kartoshkali kotlet', "Cutlet with potatoes"), 310, 'portion', { weight: '300 г' , image: '/menu/cutlet.jpg' }),
  item('mains', 'manti', n('Манты из говядины', "Mol go'shtli manti", "Beef manti"), 70, 'pc', { image: '/menu/manti.jpg' }),
  item('mains', 'lyulya-beef-pc', n('Люля из говядины', "Mol go'shtidan lyulya", "Beef lula kebab"), 200, 'pc', { image: '/menu/lyulya-beef.jpg' }),
  item('mains', 'lyulya-chicken-pc', n('Люля из курицы', 'Tovuq lyulya-kabob', "Chicken lula kebab"), 180, 'pc', { image: '/menu/lyulya-chicken.jpg' }),

  // Первые блюда
  item('soups', 'shurpa-beef', n('Шурпа с говядиной', "Mol go'shtli sho'rva", "Beef shurpa"), 310, 'portion', { weight: '400 г' , image: '/menu/shurpa-beef.jpg' }),
  item('soups', 'shurpa-lamb', n('Шурпа с бараниной', "Qo'y go'shtli sho'rva", "Lamb shurpa"), 370, 'portion', { weight: '400 г', popular: true , image: '/menu/shurpa-lamb.jpg' }),
  item('soups', 'lagman', n('Лагман', "Lag'mon", "Lagman"), 310, 'portion', { weight: '400 г', popular: true , image: '/menu/lagman.jpg' }),
  item('soups', 'mastava', n('Мастава', 'Mastava', "Mastava"), 310, 'portion', { weight: '400 г' , image: '/menu/mastava.jpg' }),
  item('soups', 'chicken-soup', n('Куриный суп', "Tovuq sho'rva", "Chicken soup"), 260, 'portion', { weight: '400 г' , image: '/menu/chicken-soup.jpg' }),
  item('soups', 'borsch', n('Борщ', 'Borsh', "Borscht"), 260, 'portion', { weight: '400 г' , image: '/menu/borsch.jpg' }),
  item('soups', 'pelmeni', n('Пельмени', 'Pelmen', "Pelmeni"), 310, 'portion', { weight: '350 г' , image: '/menu/pelmeni.jpg' }),
  item('soups', 'chuchvara', n('Чучвара', 'Chuchvara', "Chuchvara"), 310, 'portion', { weight: '400 г' , image: '/menu/chuchvara.jpg' }),

  // Выпечка
  item('bakery', 'samsa-chicken', n('Самса с курицей', 'Tovuqli somsa', "Chicken samsa"), 100, 'pc', { image: '/menu/samsa.jpg' }),
  item('bakery', 'samsa-beef', n('Самса с говядиной', "Mol go'shtli somsa", "Beef samsa"), 130, 'pc', { popular: true , image: '/menu/samsa.jpg' }),
  item('bakery', 'samsa-lamb', n('Самса с бараниной', "Qo'y go'shtli somsa", "Lamb samsa"), 150, 'pc', { image: '/menu/samsa.jpg' }),
  item('bakery', 'lepeshka', n('Лепёшка тандырная', 'Tandir non', "Tandoor flatbread"), 60, 'pc', { image: '/menu/lepeshka.jpg' }),
  item('bakery', 'cheburek', n('Чебурек с говядиной', "Mol go'shtli cheburek", "Beef cheburek"), 100, 'pc', { image: '/menu/cheburek.jpg' }),
  item('bakery', 'meat-lepeshka', n('Лепёшка с мясом', "Go'shtli non", "Meat flatbread"), 200, 'pc', { image: '/menu/meat-lepeshka.jpg' }),

  // Салаты и десерты
  item('salads', 'salad-vitamin', n('Салат витаминный', 'Vitaminli salat', "Vitamin salad"), 100, 'portion', { image: '/menu/salad-vitamin.jpg' }),
  item('salads', 'salad-fresh', n('Салат из свежих овощей', 'Yangi sabzavotli salat', "Fresh vegetable salad"), 150, 'portion', { weight: '150 г' , image: '/menu/salad-fresh.jpg' }),
  item('salads', 'cheesecake', n('Чизкейк домашний', 'Uy chizkeyki', "Homemade cheesecake"), 150, 'pc', { image: '/menu/cheesecake.jpg' }),
  item('salads', 'pakhlava', n('Пахлава домашняя', 'Uy paxlavasi', "Homemade baklava"), 120, 'g100', { image: '/menu/pakhlava.jpg' }),

  // Гарниры и соусы
  item('sides', 'potato', n('Картошка по-деревенски', 'Qishloqcha kartoshka', "Country-style potatoes"), 70, 'g100', { image: '/menu/potato.jpg' }),
  item('sides', 'sauce-garlic', n('Соус белый чесночный', 'Oq sarimsoqli sous', "White garlic sauce"), 50, 'pc', { weight: '80 г' , image: '/menu/sauce-garlic.jpg' }),
  item('sides', 'sauce-tomato', n('Соус томатный острый', 'Achchiq pomidor sousi', "Spicy tomato sauce"), 50, 'pc', { weight: '80 г' , image: '/menu/sauce-tomato.jpg' }),
  item('sides', 'adjika', n('Аджика домашняя', 'Uy adjikasi', "Homemade adjika"), 100, 'pc', { weight: '80 г' , image: '/menu/adjika.jpg' }),

  // Чай
  item('tea', 'milk-oolong', n('Молочный улун', 'Sutli ulun', "Milk oolong"), 150, 'l', { image: '/menu/milk-oolong.jpg' }),
  item('tea', 'black-tea', n('Чёрный классический', 'Klassik qora choy', "Classic black tea"), 100, 'l', { image: '/menu/black-tea.jpg' }),
  item('tea', 'black-thyme', n('Чёрный с чабрецом', 'Kakkuotli qora choy', "Black tea with thyme"), 150, 'l', { image: '/menu/black-thyme.jpg' }),
  item('tea', 'black-bergamot', n('Чёрный с бергамотом', 'Bergamotli qora choy', "Black tea with bergamot"), 150, 'l', { image: '/menu/black-bergamot.jpg' }),
  item('tea', 'green-tea', n('Зелёный классический', "Klassik ko'k choy", "Classic green tea"), 100, 'l', { image: '/menu/green-tea.jpg' }),
];

export const DEFAULT_SETTINGS = {
  cafeName: 'Мясомания №1',
  cafePhone: '+7 (962) 185-74-04',
  cafeAddress: 'Кострома, Кинешемское шоссе, 76Б',
  cafeLat: null,
  cafeLng: null,
  timezone: 'Europe/Moscow',
  workFrom: '10:00',
  workTo: '22:00',
  acceptOrders: true, // master switch: false = cafe closed for orders
  webOrders: true, // customers without Telegram can order from the website (staff call them to confirm)
  requirePhone: true, // customer must confirm their phone via Telegram before the first order
  dailyReport: true, // send admins a report 10 min after closing time
  delivery: true,
  pickup: true,
  deliveryFee: 300,
  deliveryRadiusKm: 10,
  freeDeliveryFrom: 3000, // free delivery from this food total within deliveryRadiusKm (0 = never)
  freeDeliveryFarFrom: 5000, // … and beyond deliveryRadiusKm
  deliveryPerKm: 0, // price per km (admin or cashier sets it); 0 = flat deliveryFee
  deliveryRulesV: 1,
  minOrder: 0,
  payCash: true,
  paySbp: true,
  sbpPhone: '+7 (962) 185-74-04',
  sbpBank: '',
  sbpName: '',
  sbpLink: '', // payment link from the cafe's bank (https://qr.nspk.ru/…); shows a «Pay» button
  // Links page (/links, for the Instagram bio). Empty = the button is hidden.
  linkTelegram: 'https://t.me/myasomania_no1_bot',
  linkWhatsapp: '+7 (962) 185-74-04',
  linkInstagram: '',
  linkVk: '',
  linkMax: '',
  heroVideo: '', // video shown at the top of the menu
  heroVideos: ['/hero/hero-2.mp4', '/hero/hero-3.mp4', '/hero/hero-4.mp4', '/hero/hero-1.mp4'], // played one after another, in a loop
};

// Skewered kebabs (shashlik, lula) were moved out of "Mangal" into their own category.
export const KEBAB_IDS = ['lyulya-chicken', 'shashlik-breast', 'lyulya-beef', 'shashlik-beef', 'lyulya-lamb', 'shashlik-lamb'];

export function defaultMenu() {
  return {
    categories: structuredClone(DEFAULT_CATEGORIES),
    items: structuredClone(DEFAULT_ITEMS),
  };
}
