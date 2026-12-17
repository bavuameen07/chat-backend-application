export const quickReactions = ['❤️', '😂', '😮', '😢', '🔥', '👍'];

const entries = values => values.map(([emoji, name]) => ({ emoji, name }));

export const emojiCategories = [
  { id: 'smileys', label: 'Smileys & People', icon: 'sentiment_satisfied', emojis: entries([
    ['😀','grinning face'],['😃','smiling face open mouth'],['😄','smiling face smiling eyes'],['😁','beaming face'],['😆','grinning squinting face'],['😅','grinning face sweat'],['😂','face tears of joy'],['🤣','rolling on floor laughing'],['🥹','face holding back tears'],['😊','smiling face smiling eyes'],['😇','smiling face halo'],['🙂','slightly smiling face'],['🙃','upside down face'],['😉','winking face'],['😍','heart eyes'],['🥰','smiling face hearts'],['😘','face blowing a kiss'],['😋','face savoring food'],['😎','smiling face sunglasses'],['🤔','thinking face'],['🤗','hugging face'],['🤩','star struck'],['😴','sleeping face'],['😭','loudly crying face'],['😤','face steam nose'],['🤯','exploding head'],['🥳','partying face'],['👋','waving hand'],['🙌','raising hands'],['👏','clapping hands'],['🙏','folded hands'],['💪','flexed biceps'],['🫶','heart hands'],['🤝','handshake'],['👀','eyes'],
  ]) },
  { id: 'animals', label: 'Animals & Nature', icon: 'pets', emojis: entries([
    ['🐶','dog face'],['🐱','cat face'],['🐭','mouse face'],['🐹','hamster face'],['🐰','rabbit face'],['🦊','fox'],['🐻','bear'],['🐼','panda'],['🐨','koala'],['🐯','tiger face'],['🦁','lion'],['🐮','cow face'],['🐸','frog'],['🐵','monkey face'],['🐔','chicken'],['🐧','penguin'],['🐦','bird'],['🦋','butterfly'],['🐝','honeybee'],['🐢','turtle'],['🐬','dolphin'],['🦄','unicorn'],['🌸','cherry blossom'],['🌼','blossom'],['🌻','sunflower'],['🌱','seedling'],['🌲','evergreen tree'],['🍀','four leaf clover'],['🌈','rainbow'],['☀️','sun'],['🌙','crescent moon'],['⭐','star'],['🔥','fire'],['💧','droplet'],['🌊','water wave'],
  ]) },
  { id: 'food', label: 'Food & Drink', icon: 'restaurant', emojis: entries([
    ['🍏','green apple'],['🍎','red apple'],['🍐','pear'],['🍊','orange'],['🍋','lemon'],['🍌','banana'],['🍉','watermelon'],['🍇','grapes'],['🍓','strawberry'],['🫐','blueberries'],['🍒','cherries'],['🍍','pineapple'],['🥑','avocado'],['🍕','pizza'],['🍔','hamburger'],['🍟','french fries'],['🌮','taco'],['🍜','steaming bowl'],['🍣','sushi'],['🍩','doughnut'],['🍪','cookie'],['🎂','birthday cake'],['🍫','chocolate bar'],['☕','hot beverage'],['🧋','bubble tea'],['🥤','cup with straw'],['🍷','wine glass'],['🍹','tropical drink'],['🥐','croissant'],['🧀','cheese wedge'],
  ]) },
  { id: 'travel', label: 'Travel & Places', icon: 'travel_explore', emojis: entries([
    ['🚗','automobile'],['🚕','taxi'],['🚌','bus'],['🚎','trolleybus'],['🏎️','racing car'],['🚲','bicycle'],['🛵','motor scooter'],['🚆','train'],['✈️','airplane'],['🚀','rocket'],['🛸','flying saucer'],['🚁','helicopter'],['⛵','sailboat'],['🚢','ship'],['🗺️','world map'],['🧭','compass'],['🏖️','beach with umbrella'],['🏝️','desert island'],['🏔️','snow capped mountain'],['🌋','volcano'],['🏕️','camping'],['🏙️','cityscape'],['🌃','night with stars'],['🌉','bridge at night'],['🏰','castle'],['🗼','tokyo tower'],['🗽','statue of liberty'],['⛲','fountain'],['🏠','house'],['🌍','globe europe africa'],
  ]) },
  { id: 'activities', label: 'Activities', icon: 'sports_soccer', emojis: entries([
    ['⚽','soccer ball'],['🏀','basketball'],['🏈','american football'],['⚾','baseball'],['🎾','tennis'],['🏐','volleyball'],['🏉','rugby football'],['🎱','pool 8 ball'],['🏓','ping pong'],['🏸','badminton'],['🥊','boxing glove'],['🥋','martial arts uniform'],['⛳','golf hole'],['⛷️','skier'],['🏂','snowboarder'],['🏄','person surfing'],['🎮','video game'],['🕹️','joystick'],['🎯','bullseye'],['🎲','game die'],['🎳','bowling'],['🎨','artist palette'],['🎭','performing arts'],['🎤','microphone'],['🎧','headphone'],['🎼','musical score'],['🎹','musical keyboard'],['🥁','drum'],['🎸','guitar'],['🏆','trophy'],['🥇','first place medal'],['🎉','party popper'],['🎊','confetti ball'],
  ]) },
  { id: 'objects', label: 'Objects', icon: 'lightbulb', emojis: entries([
    ['⌚','watch'],['📱','mobile phone'],['💻','laptop'],['⌨️','keyboard'],['🖥️','desktop computer'],['📷','camera'],['🎥','movie camera'],['💡','light bulb'],['🔦','flashlight'],['📚','books'],['📖','open book'],['✏️','pencil'],['🖊️','pen'],['📝','memo'],['📌','pushpin'],['📎','paperclip'],['✂️','scissors'],['🔒','locked'],['🔑','key'],['🛠️','hammer and wrench'],['⚙️','gear'],['🧰','toolbox'],['🎁','wrapped gift'],['💎','gem stone'],['💰','money bag'],['💳','credit card'],['🧸','teddy bear'],['🕯️','candle'],['🪄','magic wand'],['🧹','broom'],['🪴','potted plant'],['📦','package'],['🔋','battery'],
  ]) },
  { id: 'symbols', label: 'Symbols', icon: 'interests', emojis: entries([
    ['❤️','red heart'],['🧡','orange heart'],['💛','yellow heart'],['💚','green heart'],['💙','blue heart'],['💜','purple heart'],['🖤','black heart'],['🤍','white heart'],['💔','broken heart'],['💕','two hearts'],['💞','revolving hearts'],['💯','hundred points'],['💢','anger symbol'],['💥','collision'],['💫','dizzy'],['💦','sweat droplets'],['💤','zzz'],['✅','check mark button'],['❌','cross mark'],['❓','question mark'],['❗','exclamation mark'],['⚠️','warning'],['♻️','recycling symbol'],['🔔','bell'],['🔕','bell with slash'],['✨','sparkles'],['➕','plus'],['➖','minus'],['♾️','infinity'],['🔴','red circle'],['🟢','green circle'],['🔵','blue circle'],
  ]) },
  { id: 'flags', label: 'Flags', icon: 'flag', emojis: entries([
    ['🏁','chequered flag'],['🚩','triangular flag'],['🎌','crossed flags'],['🏳️','white flag'],['🏴','black flag'],['🏳️‍🌈','rainbow flag'],['🏳️‍⚧️','transgender flag'],['🇺🇸','flag united states'],['🇬🇧','flag united kingdom'],['🇨🇦','flag canada'],['🇦🇺','flag australia'],['🇮🇳','flag india'],['🇯🇵','flag japan'],['🇰🇷','flag south korea'],['🇧🇷','flag brazil'],['🇫🇷','flag france'],['🇩🇪','flag germany'],['🇮🇹','flag italy'],['🇪🇸','flag spain'],['🇲🇽','flag mexico'],['🇳🇿','flag new zealand'],['🇸🇬','flag singapore'],['🇿🇦','flag south africa'],['🇺🇦','flag ukraine'],
  ]) },
];

export const allEmojis = emojiCategories.flatMap(category => category.emojis);
