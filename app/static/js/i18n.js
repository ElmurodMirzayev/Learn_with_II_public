(() => {
    const STORAGE_KEY = "elver_language";
    const SUPPORTED = new Set(["uz", "ru", "en"]);

    const uz = {
        "Главная":"Bosh sahifa", "Библиотека":"Kutubxona", "Как это работает":"Qanday ishlaydi",
        "Выйти":"Chiqish", "Войти":"Kirish", "Регистрация":"Ro‘yxatdan o‘tish", "Создать аккаунт":"Hisob yaratish",
        "Профиль":"Profil", "Основная навигация":"Asosiy navigatsiya", "Мобильная навигация":"Mobil navigatsiya",
        "Открыть меню":"Menyuni ochish", "Выбор языка":"Tilni tanlash", "ElVer — на главную":"ElVer — bosh sahifaga",
        "© 2026 ElVer. Учитесь в своём темпе.":"© 2026 ElVer. O‘z sur’atingizda o‘rganing.", "К библиотеке":"Kutubxonaga",
        "ElVer — учитесь осмысленно":"ElVer — tushunib o‘rganing", "Учебник, практика и AI в одном месте":"Darslik, mashq va AI bir joyda",
        "Не просто читайте.":"Shunchaki o‘qimang.", "Понимайте и запоминайте.":"Tushuning va eslab qoling.",
        "Изучайте школьные книги по темам, проходите тесты и получайте персональную обратную связь от AI.":"Maktab darsliklarini mavzular bo‘yicha o‘rganing, testlarni yeching va AIdan shaxsiy tavsiyalar oling.",
        "Открыть библиотеку":"Kutubxonani ochish", "Начать бесплатно":"Bepul boshlash", "Сегодня":"Bugun", "План обучения":"O‘quv rejasi",
        "Прочитать тему":"Mavzuni o‘qish", "Коротко и по порядку":"Qisqa va tartibli", "Проверить знания":"Bilimni tekshirish",
        "Тест по прочитанному":"O‘qilgan mavzu bo‘yicha test", "Получить разбор":"Tahlil olish", "Подсказки от AI":"AIdan maslahatlar",
        "Выберите учебник":"Darslikni tanlang", "Продолжите чтение или начните новую тему — всё разбито на удобные части.":"O‘qishni davom ettiring yoki yangi mavzuni boshlang — hammasi qulay qismlarga bo‘lingan.",
        "Войдите, чтобы открыть книги":"Kitoblarni ochish uchun kiring", "Загружаем библиотеку…":"Kutubxona yuklanmoqda…",
        "Войдите в аккаунт, чтобы увидеть доступные учебники.":"Mavjud darsliklarni ko‘rish uchun hisobga kiring.", "Добавить книгу":"Kitob qo‘shish",
        "Простой процесс":"Oddiy jarayon", "От чтения к уверенному ответу":"O‘qishdan ishonchli javobgacha", "Читайте по темам":"Mavzular bo‘yicha o‘qing",
        "Не теряйтесь в длинном учебнике: двигайтесь небольшими, логичными блоками.":"Uzun darslikda adashmang: kichik va mantiqiy qismlar bilan oldinga yuring.",
        "Проверьте себя":"O‘zingizni tekshiring", "Выберите тест или письменный пересказ и сразу увидьте, что уже усвоено.":"Test yoki yozma bayonni tanlang va nimani o‘zlashtirganingizni darhol ko‘ring.",
        "Закройте пробелы":"Kamchiliklarni to‘ldiring", "Получите понятную обратную связь и вернитесь именно к тем моментам, которые стоит повторить.":"Tushunarli fikr-mulohaza oling va takrorlash kerak bo‘lgan joylarga qayting.",
        "Новая книга":"Yangi kitob", "Закрыть":"Yopish", "Название":"Nomi", "Например, Биология — 9 класс":"Masalan, Biologiya — 9-sinf",
        "Автор":"Muallif", "Имя автора":"Muallif ismi", "Описание":"Tavsif", "Кратко опишите книгу":"Kitobni qisqacha tavsiflang",
        "Обложка":"Muqova", "PDF-файл":"PDF fayl", "Отмена":"Bekor qilish", "Создать книгу":"Kitob yaratish",
        "Мой профиль — ElVer":"Mening profilim — ElVer", "Вернуться к библиотеке":"Kutubxonaga qaytish", "Администратор":"Administrator",
        "Имя пользователя":"Foydalanuvchi nomi", "Электронная почта":"Elektron pochta", "Безопасность аккаунта":"Hisob xavfsizligi",
        "Email подтверждён":"Email tasdiqlangan", "Email подтвержден.":"Email tasdiqlandi.", "Подтвердите email":"Emailni tasdiqlang",
        "Мы отправим короткий код на":"Biz qisqa kodni quyidagi manzilga yuboramiz:",
        "Подтверждение защищает ваш аккаунт и открывает учебные материалы.":"Tasdiqlash hisobingizni himoya qiladi va o‘quv materiallarini ochadi.",
        "Отправить код":"Kodni yuborish", "Код из письма":"Xatdagi kod", "Введите код":"Kodni kiriting", "Подтвердить":"Tasdiqlash",
        "Отправить код повторно":"Kodni qayta yuborish", "Проверка знаний — ElVer":"Bilim tekshiruvi — ElVer", "Вернуться к теме":"Mavzuga qaytish",
        "Готовим вопросы…":"Savollar tayyorlanmoqda…", "Проверка знаний":"Bilimni tekshirish", "Выберите один вариант ответа в каждом вопросе.":"Har bir savolda bitta javob variantini tanlang.",
        "Ответов":"Javoblar", "Завершить":"Yakunlash", "Редактировать вопросы":"Savollarni tahrirlash", "Сохранить":"Saqlash",
        "Отменить":"Bekor qilish", "Добавить вопрос":"Savol qo‘shish", "Остался один шаг":"Yana bir qadam qoldi", "Завершить тест?":"Testni yakunlaysizmi?",
        "Вы ещё не ответили на все вопросы. Завершить тест сейчас?":"Siz hali barcha savollarga javob bermadingiz. Testni hozir yakunlaysizmi?",
        "Продолжить тест":"Testni davom ettirish", "Тест завершён":"Test yakunlandi", "Ваш результат":"Natijangiz", "Время":"Vaqt",
        "Верные ответы":"To‘g‘ri javoblar", "Письменная проверка — ElVer":"Yozma tekshiruv — ElVer", "Письменная проверка с AI":"AI bilan yozma tekshiruv",
        "Расскажите тему своими словами":"Mavzuni o‘z so‘zlaringiz bilan tushuntiring",
        "Не пытайтесь повторить текст дословно. Запишите главное, что поняли и запомнили — AI отметит сильные стороны и подскажет, что стоит повторить.":"Matnni so‘zma-so‘z takrorlashga urinmang. Tushungan va eslab qolgan asosiy fikrlaringizni yozing — AI kuchli tomonlarni ko‘rsatadi va nimalarni takrorlash kerakligini aytadi.",
        "Ваш ответ":"Javobingiz", "Пишите свободно":"Erkin yozing", "Начните с основных мыслей темы…":"Mavzuning asosiy fikrlaridan boshlang…",
        "Ответ будет проверен только по материалу выбранной темы.":"Javob faqat tanlangan mavzu materiali asosida tekshiriladi.", "Проверить ответ":"Javobni tekshirish",
        "Персональный разбор":"Shaxsiy tahlil", "Обратная связь":"Fikr-mulohaza", "Попробовать ещё раз":"Yana urinib ko‘rish",
        "Вход — ElVer":"Kirish — ElVer", "С возвращением":"Qaytganingiz bilan", "Продолжайте с того места, где остановились.":"To‘xtagan joyingizdan davom eting.",
        "Ваши учебники, темы и тесты уже ждут вас.":"Darsliklaringiz, mavzularingiz va testlaringiz sizni kutmoqda.", "Личный кабинет":"Shaxsiy kabinet",
        "Войти в ElVer":"ElVerga kirish", "Введите имя пользователя и пароль.":"Foydalanuvchi nomi va parolni kiriting.", "Ваш логин":"Loginingiz",
        "Пароль":"Parol", "Введите пароль":"Parolni kiriting", "Нет аккаунта?":"Hisobingiz yo‘qmi?", "Зарегистрироваться":"Ro‘yxatdan o‘tish",
        "Регистрация — ElVer":"Ro‘yxatdan o‘tish — ElVer", "Новый старт":"Yangi boshlanish", "Учиться легче, когда виден прогресс.":"Natija ko‘rinib tursa, o‘rganish osonroq.",
        "Книги удобно разбиты на темы":"Kitoblar qulay mavzularga bo‘lingan", "Два формата проверки знаний":"Bilimni tekshirishning ikki turi",
        "Понятная обратная связь от AI":"AIdan tushunarli fikr-mulohaza", "Бесплатный аккаунт":"Bepul hisob", "Создание аккаунта":"Hisob yaratish",
        "Заполните данные — это займёт меньше минуты.":"Ma’lumotlarni kiriting — bu bir daqiqadan kam vaqt oladi.", "Имя":"Ism", "Ваше имя":"Ismingiz",
        "Фамилия":"Familiya", "Ваша фамилия":"Familiyangiz", "Придумайте логин":"Login o‘ylab toping", "Не менее 8 символов":"Kamida 8 ta belgi",
        "Повторите пароль":"Parolni takrorlang", "Ещё раз":"Yana bir bor", "Уже есть аккаунт?":"Hisobingiz bormi?",
        "Чтение книги":"Kitob o‘qish", "Темы":"Mavzular", "Темы книги":"Kitob mavzulari", "Закрыть список тем":"Mavzular ro‘yxatini yopish",
        "Список тем книги":"Kitob mavzulari ro‘yxati", "Загрузка...":"Yuklanmoqda...", "Изменить тему":"Mavzuni o‘zgartirish",
        "Отменить изменение":"O‘zgartirishni bekor qilish", "Удалить тему":"Mavzuni o‘chirish", "Загрузка PDF...":"PDF yuklanmoqda...",
        "Уменьшить страницу":"Sahifani kichraytirish", "Увеличить страницу":"Sahifani kattalashtirish", "Открыть PDF в новой вкладке":"PDFni yangi oynada ochish",
        "Назад":"Orqaga", "Вперёд":"Oldinga", "Проверить себя":"O‘zingizni tekshiring", "Наверх":"Yuqoriga",
        "На какую тему хотите проверить себя?":"Qaysi mavzu bo‘yicha o‘zingizni tekshirmoqchisiz?", "Выбрать другую тему":"Boshqa mavzuni tanlash",
        "Тест":"Test", "Выбирайте правильные варианты ответов":"To‘g‘ri javob variantlarini tanlang", "Рассказать о теме":"Mavzuni tushuntirish",
        "Напишите своими словами, что вы запомнили":"Eslab qolganlaringizni o‘z so‘zlaringiz bilan yozing", "Выбрать другой режим":"Boshqa usulni tanlash",
        "Сколько вопросов?":"Nechta savol?", "Можно выбрать от 1 до 20 вопросов.":"1 dan 20 tagacha savol tanlash mumkin.", "Количество вопросов":"Savollar soni",
        "Выбрать правильные варианты в готовых вопросах":"Tayyor savollarda to‘g‘ri javoblarni tanlash", "Создать новые вопросы по содержанию темы":"Mavzu mazmuni bo‘yicha yangi savollar yaratish",
        "Продолжить":"Davom etish", "Структурировать":"Tuzilmalash", "Структурировать книгу по темам":"Kitobni mavzular bo‘yicha tuzilmalash",
        "Темы в формате JSON":"JSON formatidagi mavzular", "Новая тема":"Yangi mavzu", "Содержание":"Mazmun", "Добавить тему":"Mavzu qo‘shish",
        "Заполните оба поля.":"Ikkala maydonni to‘ldiring.", "Входим…":"Kirilmoqda…", "Не удалось войти. Проверьте данные.":"Kirish amalga oshmadi. Ma’lumotlarni tekshiring.",
        "Вход выполнен. Открываем библиотеку…":"Kirish muvaffaqiyatli. Kutubxona ochilmoqda…", "Сервер временно недоступен.":"Server vaqtincha ishlamayapti.",
        "Заполните все поля.":"Barcha maydonlarni to‘ldiring.", "Пароли не совпадают.":"Parollar mos kelmadi.", "Создаём аккаунт…":"Hisob yaratilmoqda…",
        "Не удалось создать аккаунт.":"Hisob yaratib bo‘lmadi.", "Аккаунт создан. Переходим ко входу…":"Hisob yaratildi. Kirish sahifasiga o‘tilmoqda…",
        "Не удалось загрузить книги.":"Kitoblarni yuklab bo‘lmadi.", "Ошибка соединения с сервером.":"Server bilan aloqa xatosi.", "Пока нет доступных книг.":"Hozircha mavjud kitoblar yo‘q.",
        "Отправляем...":"Yuborilmoqda...", "Код отправлен на вашу почту.":"Kod elektron pochtangizga yuborildi.", "Не удалось отправить код. Попробуйте ещё раз.":"Kodni yuborib bo‘lmadi. Qayta urinib ko‘ring.",
        "Введите код из письма.":"Xatdagi kodni kiriting.", "Проверяем...":"Tekshirilmoqda...", "Не удалось подтвердить код. Попробуйте ещё раз.":"Kodni tasdiqlab bo‘lmadi. Qayta urinib ko‘ring.",
        "Неверный код. Проверьте письмо и попробуйте ещё раз.":"Kod noto‘g‘ri. Xatni tekshirib, qayta urinib ko‘ring.", "Срок действия кода истёк. Отправьте новый код.":"Kodning amal qilish muddati tugadi. Yangi kod yuboring.",
        "Книга не выбрана.":"Kitob tanlanmagan.", "PDF-файл для этой книги недоступен.":"Bu kitob uchun PDF fayl mavjud emas.", "Не удалось загрузить книгу.":"Kitobni yuklab bo‘lmadi.",
        "Не удалось открыть PDF в просмотрщике. Откройте его в новой вкладке.":"PDFni ko‘ruvchida ochib bo‘lmadi. Uni yangi oynada oching.", "Выберите режим":"Usulni tanlang",
        "Настройте тест":"Testni sozlang", "Загрузка тем...":"Mavzular yuklanmoqda...", "Для этой книги пока нет доступных тем.":"Bu kitob uchun hozircha mavzular yo‘q.",
        "Не удалось загрузить список тем.":"Mavzular ro‘yxatini yuklab bo‘lmadi.", "Генерируем вопросы...":"Savollar yaratilmoqda...", "Открываем тест...":"Test ochilmoqda...",
        "Не удалось подготовить тест. Попробуйте ещё раз.":"Testni tayyorlab bo‘lmadi. Qayta urinib ko‘ring.", "В этой книге пока нет тем.":"Bu kitobda hozircha mavzular yo‘q.",
        "Напишите ответ перед отправкой.":"Yuborishdan oldin javob yozing.", "ИИ не вернул текст ответа. Попробуйте ещё раз.":"AI javob matnini qaytarmadi. Qayta urinib ko‘ring.",
        "Не удалось получить ответ. Попробуйте ещё раз.":"Javobni olib bo‘lmadi. Qayta urinib ko‘ring.", "ИИ проверяет ответ...":"AI javobni tekshirmoqda...", "Отправить ответ":"Javobni yuborish",
        "Тема не выбрана.":"Mavzu tanlanmagan.", "Пока нет вопросов по этой теме.":"Bu mavzu bo‘yicha hozircha savollar yo‘q.", "Не удалось загрузить вопросы.":"Savollarni yuklab bo‘lmadi.",
        "Вы ответили на все вопросы. Завершить тест?":"Siz barcha savollarga javob berdingiz. Testni yakunlaysizmi?", "Вы ответили на все вопросы.":"Siz barcha savollarga javob berdingiz.",
        "Добавить вариант":"Variant qo‘shish", "Правильный вариант":"To‘g‘ri variant", "Текст нового варианта":"Yangi variant matni", "Текст нового вопроса":"Yangi savol matni",
        "Текст варианта":"Variant matni", "Удалить вопрос":"Savolni o‘chirish", "Удалить вариант":"Variantni o‘chirish", "Убрать вариант":"Variantni olib tashlash"
    };

    const en = {
        "Главная":"Home", "Библиотека":"Library", "Как это работает":"How it works", "Выйти":"Log out", "Войти":"Log in",
        "Регистрация":"Sign up", "Создать аккаунт":"Create account", "Профиль":"Profile", "Открыть меню":"Open menu", "Выбор языка":"Language selection",
        "Основная навигация":"Main navigation", "Мобильная навигация":"Mobile navigation", "ElVer — на главную":"ElVer — home",
        "© 2026 ElVer. Учитесь в своём темпе.":"© 2026 ElVer. Learn at your own pace.", "К библиотеке":"Go to library",
        "ElVer — учитесь осмысленно":"ElVer — learn with purpose", "Учебник, практика и AI в одном месте":"Textbooks, practice and AI in one place",
        "Не просто читайте.":"Don’t just read.", "Понимайте и запоминайте.":"Understand and remember.",
        "Изучайте школьные книги по темам, проходите тесты и получайте персональную обратную связь от AI.":"Study school books by topic, take quizzes and receive personalized AI feedback.",
        "Открыть библиотеку":"Open library", "Начать бесплатно":"Start for free", "Сегодня":"Today", "План обучения":"Learning plan",
        "Прочитать тему":"Read the topic", "Коротко и по порядку":"Short and structured", "Проверить знания":"Check your knowledge",
        "Тест по прочитанному":"Quiz on what you read", "Получить разбор":"Get feedback", "Подсказки от AI":"AI suggestions",
        "Выберите учебник":"Choose a textbook", "Продолжите чтение или начните новую тему — всё разбито на удобные части.":"Continue reading or start a new topic — everything is split into manageable parts.",
        "Войдите, чтобы открыть книги":"Log in to open books", "Загружаем библиотеку…":"Loading library…", "Войдите в аккаунт, чтобы увидеть доступные учебники.":"Log in to see available textbooks.",
        "Добавить книгу":"Add book", "Простой процесс":"A simple process", "От чтения к уверенному ответу":"From reading to a confident answer",
        "Читайте по темам":"Read by topic", "Не теряйтесь в длинном учебнике: двигайтесь небольшими, логичными блоками.":"Navigate long textbooks through small, logical sections.",
        "Проверьте себя":"Test yourself", "Выберите тест или письменный пересказ и сразу увидьте, что уже усвоено.":"Choose a quiz or written summary and immediately see what you’ve learned.",
        "Закройте пробелы":"Fill knowledge gaps", "Получите понятную обратную связь и вернитесь именно к тем моментам, которые стоит повторить.":"Get clear feedback and return to exactly what you need to review.",
        "Новая книга":"New book", "Закрыть":"Close", "Название":"Title", "Например, Биология — 9 класс":"For example, Biology — Grade 9", "Автор":"Author",
        "Имя автора":"Author name", "Описание":"Description", "Кратко опишите книгу":"Briefly describe the book", "Обложка":"Cover", "PDF-файл":"PDF file",
        "Отмена":"Cancel", "Создать книгу":"Create book", "Мой профиль — ElVer":"My profile — ElVer", "Вернуться к библиотеке":"Back to library",
        "Администратор":"Administrator", "Имя пользователя":"Username", "Электронная почта":"Email address", "Безопасность аккаунта":"Account security",
        "Email подтверждён":"Email verified", "Email подтвержден.":"Email verified.", "Подтвердите email":"Verify your email", "Подтверждение защищает ваш аккаунт и открывает учебные материалы.":"Verification protects your account and unlocks learning materials.",
        "Отправить код":"Send code", "Код из письма":"Code from the email", "Введите код":"Enter code", "Подтвердить":"Verify", "Отправить код повторно":"Resend code",
        "Проверка знаний — ElVer":"Knowledge check — ElVer", "Вернуться к теме":"Back to topic", "Готовим вопросы…":"Preparing questions…", "Проверка знаний":"Knowledge check",
        "Выберите один вариант ответа в каждом вопросе.":"Choose one answer for each question.", "Ответов":"Answers", "Завершить":"Finish", "Редактировать вопросы":"Edit questions",
        "Сохранить":"Save", "Отменить":"Cancel", "Добавить вопрос":"Add question", "Остался один шаг":"One step left", "Завершить тест?":"Finish the quiz?",
        "Вы ещё не ответили на все вопросы. Завершить тест сейчас?":"You haven’t answered every question yet. Finish the quiz now?", "Продолжить тест":"Continue quiz",
        "Тест завершён":"Quiz completed", "Ваш результат":"Your result", "Время":"Time", "Верные ответы":"Correct answers",
        "Письменная проверка — ElVer":"Written review — ElVer", "Письменная проверка с AI":"AI written review", "Расскажите тему своими словами":"Explain the topic in your own words",
        "Не пытайтесь повторить текст дословно. Запишите главное, что поняли и запомнили — AI отметит сильные стороны и подскажет, что стоит повторить.":"Don’t repeat the text word for word. Write the key ideas you understood and remembered — AI will highlight strengths and suggest what to review.",
        "Ваш ответ":"Your answer", "Пишите свободно":"Write freely", "Начните с основных мыслей темы…":"Start with the main ideas…",
        "Ответ будет проверен только по материалу выбранной темы.":"Your answer will be checked only against the selected topic.", "Проверить ответ":"Check answer",
        "Персональный разбор":"Personal review", "Обратная связь":"Feedback", "Попробовать ещё раз":"Try again",
        "Вход — ElVer":"Log in — ElVer", "С возвращением":"Welcome back", "Продолжайте с того места, где остановились.":"Continue where you left off.",
        "Ваши учебники, темы и тесты уже ждут вас.":"Your textbooks, topics and quizzes are waiting for you.", "Личный кабинет":"Your account",
        "Войти в ElVer":"Log in to ElVer", "Введите имя пользователя и пароль.":"Enter your username and password.", "Ваш логин":"Your username", "Пароль":"Password",
        "Введите пароль":"Enter password", "Нет аккаунта?":"Don’t have an account?", "Зарегистрироваться":"Sign up", "Регистрация — ElVer":"Sign up — ElVer",
        "Новый старт":"A fresh start", "Учиться легче, когда виден прогресс.":"Learning is easier when you can see progress.", "Книги удобно разбиты на темы":"Books are organized into topics",
        "Два формата проверки знаний":"Two knowledge-check formats", "Понятная обратная связь от AI":"Clear feedback from AI", "Бесплатный аккаунт":"Free account",
        "Создание аккаунта":"Create an account", "Заполните данные — это займёт меньше минуты.":"Fill in your details — it takes less than a minute.", "Имя":"First name",
        "Ваше имя":"Your first name", "Фамилия":"Last name", "Ваша фамилия":"Your last name", "Придумайте логин":"Choose a username", "Не менее 8 символов":"At least 8 characters",
        "Повторите пароль":"Confirm password", "Ещё раз":"Enter it again", "Уже есть аккаунт?":"Already have an account?",
        "Чтение книги":"Reading", "Темы":"Topics", "Темы книги":"Book topics", "Закрыть список тем":"Close topic list", "Список тем книги":"Book topic list",
        "Загрузка...":"Loading...", "Изменить тему":"Edit topic", "Отменить изменение":"Cancel editing", "Удалить тему":"Delete topic", "Загрузка PDF...":"Loading PDF...",
        "Уменьшить страницу":"Zoom out", "Увеличить страницу":"Zoom in", "Открыть PDF в новой вкладке":"Open PDF in a new tab", "Назад":"Back", "Вперёд":"Next",
        "Наверх":"Back to top", "На какую тему хотите проверить себя?":"Which topic do you want to review?", "Выбрать другую тему":"Choose another topic",
        "Тест":"Quiz", "Выбирайте правильные варианты ответов":"Choose the correct answers", "Рассказать о теме":"Explain the topic", "Напишите своими словами, что вы запомнили":"Write what you remember in your own words",
        "Выбрать другой режим":"Choose another mode", "Сколько вопросов?":"How many questions?", "Можно выбрать от 1 до 20 вопросов.":"Choose from 1 to 20 questions.",
        "Количество вопросов":"Number of questions", "Выбрать правильные варианты в готовых вопросах":"Choose the correct answers in prepared questions",
        "Создать новые вопросы по содержанию темы":"Generate new questions from the topic", "Продолжить":"Continue", "Структурировать":"Structure",
        "Структурировать книгу по темам":"Structure the book by topic", "Темы в формате JSON":"Topics in JSON format", "Новая тема":"New topic", "Содержание":"Content", "Добавить тему":"Add topic",
        "Заполните оба поля.":"Complete both fields.", "Входим…":"Logging in…", "Не удалось войти. Проверьте данные.":"Could not log in. Check your details.",
        "Вход выполнен. Открываем библиотеку…":"Logged in. Opening the library…", "Сервер временно недоступен.":"The server is temporarily unavailable.",
        "Заполните все поля.":"Complete all fields.", "Пароли не совпадают.":"Passwords do not match.", "Создаём аккаунт…":"Creating account…", "Не удалось создать аккаунт.":"Could not create account.",
        "Аккаунт создан. Переходим ко входу…":"Account created. Opening login…", "Не удалось загрузить книги.":"Could not load books.", "Ошибка соединения с сервером.":"Server connection error.",
        "Пока нет доступных книг.":"No books are available yet.", "Отправляем...":"Sending...", "Код отправлен на вашу почту.":"The code was sent to your email.",
        "Не удалось отправить код. Попробуйте ещё раз.":"Could not send the code. Try again.", "Введите код из письма.":"Enter the code from the email.", "Проверяем...":"Checking...",
        "Не удалось подтвердить код. Попробуйте ещё раз.":"Could not verify the code. Try again.", "Неверный код. Проверьте письмо и попробуйте ещё раз.":"Incorrect code. Check the email and try again.",
        "Срок действия кода истёк. Отправьте новый код.":"The code has expired. Send a new one.", "Книга не выбрана.":"No book selected.", "PDF-файл для этой книги недоступен.":"A PDF is not available for this book.",
        "Не удалось загрузить книгу.":"Could not load the book.", "Не удалось открыть PDF в просмотрщике. Откройте его в новой вкладке.":"Could not open the PDF in the viewer. Open it in a new tab.",
        "Выберите режим":"Choose a mode", "Настройте тест":"Set up the quiz", "Загрузка тем...":"Loading topics...", "Для этой книги пока нет доступных тем.":"No topics are available for this book yet.",
        "Не удалось загрузить список тем.":"Could not load the topic list.", "Генерируем вопросы...":"Generating questions...", "Открываем тест...":"Opening quiz...",
        "Не удалось подготовить тест. Попробуйте ещё раз.":"Could not prepare the quiz. Try again.", "В этой книге пока нет тем.":"This book has no topics yet.",
        "Напишите ответ перед отправкой.":"Write an answer before submitting.", "ИИ не вернул текст ответа. Попробуйте ещё раз.":"AI did not return an answer. Try again.",
        "Не удалось получить ответ. Попробуйте ещё раз.":"Could not get an answer. Try again.", "ИИ проверяет ответ...":"AI is checking your answer...", "Отправить ответ":"Submit answer",
        "Тема не выбрана.":"No topic selected.", "Пока нет вопросов по этой теме.":"There are no questions for this topic yet.", "Не удалось загрузить вопросы.":"Could not load questions.",
        "Вы ответили на все вопросы. Завершить тест?":"You answered every question. Finish the quiz?", "Вы ответили на все вопросы.":"You answered every question.",
        "Добавить вариант":"Add option", "Правильный вариант":"Correct option", "Текст нового варианта":"New option text", "Текст нового вопроса":"New question text",
        "Текст варианта":"Option text", "Удалить вопрос":"Delete question", "Удалить вариант":"Delete option", "Убрать вариант":"Remove option"
    };

    Object.assign(uz, {
        "Заполните название, автора и описание книги.":"Kitob nomi, muallifi va tavsifini kiriting.",
        "Выберите PDF-файл книги.":"Kitobning PDF faylini tanlang.", "Файл книги должен быть в формате PDF.":"Kitob fayli PDF formatida bo‘lishi kerak.",
        "Создание...":"Yaratilmoqda...", "Создать":"Yaratish", "Не удалось создать книгу.":"Kitobni yaratib bo‘lmadi.", "Не удалось подключиться к серверу.":"Serverga ulanib bo‘lmadi.",
        "Не удалось подготовить подтверждение email. Обновите страницу.":"Email tasdiqlashni tayyorlab bo‘lmadi. Sahifani yangilang.",
        "Не удалось подтвердить email:":"Emailni tasdiqlab bo‘lmadi:", "Сохранить изменения":"O‘zgarishlarni saqlash",
        "У этой темы не указана начальная страница.":"Bu mavzu uchun boshlang‘ich sahifa ko‘rsatilmagan.",
        "Название и содержание темы не должны быть пустыми.":"Mavzu nomi va mazmuni bo‘sh bo‘lmasligi kerak.",
        "Не удалось изменить тему.":"Mavzuni o‘zgartirib bo‘lmadi.", "Не удалось удалить тему.":"Mavzuni o‘chirib bo‘lmadi.",
        "Некорректный JSON. Проверьте формат данных.":"JSON noto‘g‘ri. Ma’lumot formatini tekshiring.", "JSON должен быть непустым массивом тем.":"JSON mavzulardan iborat bo‘sh bo‘lmagan massiv bo‘lishi kerak.",
        "Сохранение...":"Saqlanmoqda...", "Не удалось структурировать книгу.":"Kitobni tuzilmalab bo‘lmadi.", "Книга успешно структурирована по темам.":"Kitob mavzular bo‘yicha muvaffaqiyatli tuzilmalandi.",
        "Заполните название и содержание темы.":"Mavzu nomi va mazmunini kiriting.", "Не удалось создать тему.":"Mavzuni yaratib bo‘lmadi.",
        "Не удалось проверить ответ.":"Javobni tekshirib bo‘lmadi.", "Проверьте введённый ответ и попробуйте ещё раз.":"Kiritilgan javobni tekshirib, qayta urinib ko‘ring.",
        "Сервер вернул некорректный формат данных.":"Server noto‘g‘ri ma’lumot formatini qaytardi.", "Сервер вернул данные не в JSON-формате.":"Server JSON formatida bo‘lmagan ma’lumot qaytardi.",
        "Заполните текст вопроса перед сохранением.":"Saqlashdan oldin savol matnini kiriting.", "У каждого вопроса должно быть минимум 2 варианта ответа.":"Har bir savolda kamida 2 ta javob varianti bo‘lishi kerak.",
        "Отметьте правильный вариант ответа для каждого вопроса.":"Har bir savol uchun to‘g‘ri javobni belgilang.", "Не удалось сохранить изменения. Проверьте консоль.":"O‘zgarishlarni saqlab bo‘lmadi.",
        "Убрать этот черновик":"Bu qoralamani olib tashlash", "Удалить этот вопрос вместе со всеми вариантами?":"Bu savolni barcha variantlari bilan o‘chirasizmi?",
        "Не удалось удалить вопрос.":"Savolni o‘chirib bo‘lmadi.", "У вопроса должно оставаться минимум 2 варианта ответа.":"Savolda kamida 2 ta javob varianti qolishi kerak.",
        "Удалить этот вариант ответа?":"Bu javob variantini o‘chirasizmi?", "Не удалось удалить вариант.":"Variantni o‘chirib bo‘lmadi.",
        "Incorrect username or password":"Foydalanuvchi nomi yoki parol noto‘g‘ri", "This username is already registred":"Bu foydalanuvchi nomi allaqachon ro‘yxatdan o‘tgan"
    });

    Object.assign(en, {
        "Заполните название, автора и описание книги.":"Enter the book title, author and description.", "Выберите PDF-файл книги.":"Select the book PDF file.",
        "Файл книги должен быть в формате PDF.":"The book file must be a PDF.", "Создание...":"Creating...", "Создать":"Create", "Не удалось создать книгу.":"Could not create the book.",
        "Не удалось подключиться к серверу.":"Could not connect to the server.", "Не удалось подготовить подтверждение email. Обновите страницу.":"Could not prepare email verification. Refresh the page.",
        "Сохранить изменения":"Save changes", "У этой темы не указана начальная страница.":"This topic has no starting page.",
        "Название и содержание темы не должны быть пустыми.":"The topic title and content cannot be empty.", "Не удалось изменить тему.":"Could not update the topic.",
        "Не удалось удалить тему.":"Could not delete the topic.", "Некорректный JSON. Проверьте формат данных.":"Invalid JSON. Check the data format.",
        "JSON должен быть непустым массивом тем.":"JSON must be a non-empty array of topics.", "Сохранение...":"Saving...", "Не удалось структурировать книгу.":"Could not structure the book.",
        "Книга успешно структурирована по темам.":"The book was successfully structured by topic.", "Заполните название и содержание темы.":"Enter the topic title and content.",
        "Не удалось создать тему.":"Could not create the topic.", "Не удалось проверить ответ.":"Could not check the answer.", "Проверьте введённый ответ и попробуйте ещё раз.":"Check your answer and try again.",
        "Сервер вернул некорректный формат данных.":"The server returned an invalid data format.", "Сервер вернул данные не в JSON-формате.":"The server returned non-JSON data.",
        "Заполните текст вопроса перед сохранением.":"Enter the question text before saving.", "У каждого вопроса должно быть минимум 2 варианта ответа.":"Every question must have at least 2 answer options.",
        "Отметьте правильный вариант ответа для каждого вопроса.":"Mark the correct answer for every question.", "Не удалось сохранить изменения. Проверьте консоль.":"Could not save the changes.",
        "Убрать этот черновик":"Remove this draft", "Удалить этот вопрос вместе со всеми вариантами?":"Delete this question and all its options?", "Не удалось удалить вопрос.":"Could not delete the question.",
        "У вопроса должно оставаться минимум 2 варианта ответа.":"A question must keep at least 2 answer options.", "Удалить этот вариант ответа?":"Delete this answer option?", "Не удалось удалить вариант.":"Could not delete the option."
    });

    const extra = window.ELVER_I18N || {};
    Object.assign(uz, extra.uz || {});
    Object.assign(en, extra.en || {});

    const ru = {
        "Incorrect username or password":"Неверное имя пользователя или пароль",
        "This username is already registred":"Это имя пользователя уже зарегистрировано"
    };
    Object.assign(ru, extra.ru || {});
    const dictionaries = { uz, en, ru };
    const textSources = new WeakMap();
    const attributeSources = new WeakMap();
    let observer;

    function readLanguage() {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            return SUPPORTED.has(stored) ? stored : "uz";
        } catch (_) {
            return "uz";
        }
    }

    let currentLanguage = readLanguage();

    function translatePattern(source, language) {
        const isUz = language === "uz";
        const rules = [
            [/^Профиль · (.+)$/, (_, value) => `${isUz ? "Profil" : "Profile"} · ${value}`],
            [/^Мы отправим короткий код на (.+)\. Подтверждение защищает ваш аккаунт и открывает учебные материалы\.$/, (_, value) => isUz ? `Biz qisqa kodni ${value} manziliga yuboramiz. Tasdiqlash hisobingizni himoya qiladi va o‘quv materiallarini ochadi.` : `We’ll send a short code to ${value}. Verification protects your account and unlocks learning materials.`],
            [/^Код отправлен на (.+)\. Он действует 10 минут\.$/, (_, value) => isUz ? `Kod ${value} manziliga yuborildi. U 10 daqiqa amal qiladi.` : `A code was sent to ${value}. It is valid for 10 minutes.`],
            [/^Сервер вернул ошибку (\d+)$/, (_, value) => isUz ? `Server ${value} xatosini qaytardi` : `The server returned error ${value}`],
            [/^Загрузка страниц: (\d+) из (\d+)$/, (_, a, b) => isUz ? `Sahifalar yuklanmoqda: ${a} / ${b}` : `Loading pages: ${a} of ${b}`],
            [/^PDF загружен: (\d+) страниц$/, (_, value) => isUz ? `PDF yuklandi: ${value} sahifa` : `PDF loaded: ${value} pages`],
            [/^Тема (\d+) из (\d+)$/, (_, a, b) => isUz ? `Mavzu ${a} / ${b}` : `Topic ${a} of ${b}`],
            [/^Тема (\d+)$/, (_, value) => isUz ? `Mavzu ${value}` : `Topic ${value}`],
            [/^Решать (\d+) .+$/, (_, value) => isUz ? `${value} ta savolni yechish` : `Answer ${value} questions`],
            [/^Генерировать (\d+) .+$/, (_, value) => isUz ? `${value} ta savol yaratish` : `Generate ${value} questions`],
            [/^Введите количество от 1 до (\d+)\.$/, (_, value) => isUz ? `1 dan ${value} gacha son kiriting.` : `Enter a number from 1 to ${value}.`],
            [/^Страница (\d+)$/, (_, value) => isUz ? `${value}-sahifa` : `Page ${value}`],
            [/^Страницы (\d+)–(\d+)$/, (_, a, b) => isUz ? `${a}–${b}-sahifalar` : `Pages ${a}–${b}`],
            [/^Начинается со страницы (\d+)$/, (_, value) => isUz ? `${value}-sahifadan boshlanadi` : `Starts on page ${value}`],
            [/^Правильно: (\d+) \/ (\d+) \(отвечено (\d+) из (\d+)\)$/, (_, a,b,c,d) => isUz ? `To‘g‘ri: ${a} / ${b} (javob berildi ${c} / ${d})` : `Correct: ${a} / ${b} (answered ${c} of ${d})`],
            [/^Время: (.+)$/, (_, value) => isUz ? `Vaqt: ${value}` : `Time: ${value}`],
            [/^(\d+) мин (\d+) сек$/, (_, a,b) => isUz ? `${a} daq ${b} son` : `${a} min ${b} sec`],
            [/^(\d+) из (\d+)$/, (_, a,b) => isUz ? `${a} / ${b}` : `${a} of ${b}`],
            [/^Осталось без ответа: (\d+)\. Завершить тест сейчас\?$/, (_, value) => isUz ? `Javobsiz qoldi: ${value}. Testni hozir yakunlaysizmi?` : `${value} unanswered. Finish the quiz now?`],
            [/^Без ответа осталось: (\d+)$/, (_, value) => isUz ? `Javobsiz qoldi: ${value}` : `Unanswered: ${value}`]
        ];
        if (Array.isArray(extra.patterns)) {
            for (const [pattern, build] of extra.patterns) {
                const match = source.match(pattern);
                if (match) return build(isUz, ...match.slice(1));
            }
        }
        for (const [pattern, replacement] of rules) {
            if (pattern.test(source)) return source.replace(pattern, replacement);
        }
        return source;
    }

    function translate(source, language = currentLanguage) {
        if (!source) return source;
        const direct = dictionaries[language]?.[source];
        if (direct) return direct;
        if (language === "ru") return source;
        const directional = source.match(/^(←\s*)?(.+?)(\s*[→↓])?$/);
        if (directional && (directional[1] || directional[3])) {
            const core = directional[2];
            const translatedCore = dictionaries[language]?.[core] || translatePattern(core, language);
            if (translatedCore !== core) return `${directional[1] || ""}${translatedCore}${directional[3] || ""}`;
        }
        return translatePattern(source, language);
    }

    function preserveWhitespace(value, translated) {
        const leading = value.match(/^\s*/)?.[0] || "";
        const trailing = value.match(/\s*$/)?.[0] || "";
        return `${leading}${translated}${trailing}`;
    }

    function shouldSkip(element) {
        return !element || element.closest?.("[data-i18n-ignore],script,style,noscript,code,pre,textarea,select,.readbook-topic-content,.written-quiz-response,.subject-card");
    }

    function translateTextNode(node, resetSource = false) {
        if (!node?.parentElement || shouldSkip(node.parentElement)) return;
        if (resetSource || !textSources.has(node)) textSources.set(node, node.data);
        const sourceValue = textSources.get(node);
        const source = sourceValue.trim().replace(/\s+/g, " ");
        if (!source) return;
        const result = translate(source);
        node.data = preserveWhitespace(sourceValue, result);
    }

    function translateAttributes(element, resetAttribute = null) {
        if (!(element instanceof Element) || shouldSkip(element)) return;
        const names = ["placeholder", "title", "aria-label"];
        let sources = attributeSources.get(element);
        if (!sources) {
            sources = {};
            attributeSources.set(element, sources);
        }
        for (const name of names) {
            if (!element.hasAttribute(name)) continue;
            if (resetAttribute === name || !(name in sources)) sources[name] = element.getAttribute(name);
            element.setAttribute(name, translate(sources[name]));
        }
    }

    function translateRoot(root, resetTextNode = null, resetAttribute = null) {
        observer?.disconnect();
        if (root?.nodeType === Node.TEXT_NODE) {
            translateTextNode(root, root === resetTextNode);
        } else if (root) {
            if (root instanceof Element) translateAttributes(root, resetAttribute);
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
            let node;
            while ((node = walker.nextNode())) {
                if (node.nodeType === Node.TEXT_NODE) translateTextNode(node, node === resetTextNode);
                else translateAttributes(node, node === resetAttribute ? resetAttribute : null);
            }
        }
        observe();
    }

    function syncSelectors() {
        document.querySelectorAll(".language-selector").forEach((selector) => {
            selector.value = currentLanguage;
            if (!selector.dataset.languageBound) {
                selector.dataset.languageBound = "true";
                selector.addEventListener("change", () => setLanguage(selector.value));
            }
        });
    }

    function setLanguage(language) {
        if (!SUPPORTED.has(language)) language = "uz";
        currentLanguage = language;
        try { localStorage.setItem(STORAGE_KEY, language); } catch (_) {}
        document.documentElement.lang = language;
        translateRoot(document.documentElement);
        syncSelectors();
        document.dispatchEvent(new CustomEvent("elver:languagechange", { detail: { language } }));
    }

    function observe() {
        if (!observer || !document.body) return;
        observer.observe(document.body, { childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:["placeholder","title","aria-label"] });
    }

    observer = new MutationObserver((mutations) => {
        observer.disconnect();
        for (const mutation of mutations) {
            if (mutation.type === "characterData") translateTextNode(mutation.target, true);
            if (mutation.type === "attributes") translateAttributes(mutation.target, mutation.attributeName);
            mutation.addedNodes?.forEach((node) => translateRoot(node));
        }
        syncSelectors();
        observe();
    });

    window.t = (source) => translate(source);
    window.getLanguage = () => currentLanguage;
    window.setLanguage = setLanguage;

    const nativeAlert = window.alert.bind(window);
    const nativeConfirm = window.confirm.bind(window);
    window.alert = (message) => nativeAlert(translate(String(message)));
    window.confirm = (message) => nativeConfirm(translate(String(message)));

    function init() {
        document.documentElement.lang = currentLanguage;
        translateRoot(document.documentElement);
        syncSelectors();
        document.documentElement.classList.remove("i18n-loading");
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once:true });
    else init();

    document.addEventListener("htmx:afterSwap", (event) => {
        translateRoot(event.detail.target);
        syncSelectors();
    });
})();
