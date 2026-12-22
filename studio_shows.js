/*!
 * Студії Гумору — плагін для Lampa
 * Коміки України, підбірки студій і телеканалів (Квартал 95, Дизель Студіо, Мамахохотала та ін.),
 * пошук по всьому YouTube і зв'язок із картками Lampa.
 * Шоу, серіали та мультфільми — з ОФІЦІЙНИХ YouTube-каналів студій (готові плейлисти),
 * фільми — додатково з каталогу TMDB.
 */
(function () {
    'use strict';

    if (window.studio_shows_plugin) return;
    window.studio_shows_plugin = true;

    var PLUGIN = 'studio_shows';
    var YT_API = 'https://www.googleapis.com/youtube/v3/';

    /* Вбудований YouTube API ключ (працює для всіх користувачів плагіна).
     * Ключ із налаштувань Lampa, якщо заданий, має пріоритет. */
    var DEFAULT_YT_KEY = 'AIzaSyAE-uRrFjh7zzLIyuHmX4ffI9CB3NVZJis';

    var CACHE_NEW = 3 * 3600000;    // «Новинки» — 3 години
    var CACHE_META = 24 * 3600000;  // обкладинки плейлистів — добу

    /* ==================================================================
     * КАТАЛОГ СТУДІЙ
     * Елемент підбірки:
     *   { t: 'Назва', p: 'PL...' }                         — один плейлист
     *   { t: 'Назва', s: [['1 сезон','PL...'], ...] }       — серіал із сезонами
     *   { t: 'Назва', q: 'Пошук у TMDB', m: 'tv'|'movie', y: рік }  — картка з каталогу TMDB (рік необов'язковий)
     * tv: id — серіал є в каталозі TMDB: плитка відкриває картку Lampa з кнопкою YouTube
     * tmdb: { company, method, genre?, nogenre? }  — додати до підбірки все від студії з TMDB
     * ================================================================== */
    var STUDIOS = [
        {
            id: 'kvartal',
            name: 'Квартал 95',
            short: '95',
            tagline: 'Вечірній Квартал, Свати, Слуга народу, Казкова Русь',
            colors: ['#f7b733', '#fc4a1a'],
            news: 'UUfCVlxInB4VuaDFLGqEQqaA',
            collections: [
                {
                    title: 'Шоу', kind: 'show', items: [
                        { t: 'Вечірній Квартал — повні випуски', p: 'PL58H4uS5fMRzV7nPb-plAadLKf5uA6wu3' },
                        { t: 'Квартал 95 — усі випуски', p: 'PL58H4uS5fMRzXJBVgYeOoD1mgik06YOjG' },
                        { t: 'Вечірній Квартал — найкраще', p: 'PL58H4uS5fMRyM2up412FV3-279cQe2Apn' },
                        { t: 'Жіночий Квартал', p: 'PL58H4uS5fMRx04uRHZfwelFyOH-IfVZB9' },
                        { t: 'Ліга Сміху', p: 'UU2iLEQOjbk4CJszj34NtqHg' },
                        { t: 'Чисто News', p: 'PL58H4uS5fMRwCBzcAEqjYujfgmdwSaktu' },
                        { t: 'Байрактар News', p: 'PL58H4uS5fMRzQ8q6hXUCPAjORE57QG62n' },
                        { t: 'Ігри Приколів', p: 'PL58H4uS5fMRxXAGAhwSdkdozQXBEFWr2Q' },
                        { t: 'Пороблено в Україні', p: 'PL58H4uS5fMRyYzDmZztv8-eUM-jsyjbqw' },
                        { t: 'Музичні номери Кварталу', p: 'PL58H4uS5fMRycNQ-yUZrrddooZinkjf9J' }
                    ]
                },
                {
                    title: 'Серіали', kind: 'series', items: [
                        { t: 'Свати', tv: 46014, s: [['1 сезон', 'PLxXOH1KX3L9z8m8ho7yA2ezkCQ8uQ3Mco'], ['2 сезон', 'PLxXOH1KX3L9wQRLxCjhbq1g9Whp5NeLNt'], ['3 сезон', 'PLxXOH1KX3L9wzoNonZ-uDREXGD1296-PL'], ['4 сезон', 'PLxXOH1KX3L9wKpX68FbGOCT6PilxILq_R'], ['5 сезон', 'PLxXOH1KX3L9y-hq-36fGwEZff_Eqn67JN'], ['6 сезон', 'PLxXOH1KX3L9ySld2U8aYBHx5jRPjSj180']] },
                        { t: 'Слуга народу', tv: 64480, s: [['1 сезон', 'PLxXOH1KX3L9yODx9IMwPRfxSjdALDkigG'], ['2 сезон', 'PLxXOH1KX3L9zN07yilNl-LIyEUE6eVRbh'], ['3 сезон', 'PLxXOH1KX3L9zqj05JNKQgjyZ2f78cNN-_']] },
                        { t: 'Папік', tv: 97917, s: [['1 сезон', 'PLxXOH1KX3L9wxMd0Y5VPT_CgXe4antEpM'], ['2 сезон', 'PLxXOH1KX3L9zkzjTooB3y4R2nZba2gPV9']] },
                        { t: 'Одного разу під Полтавою', tv: 68092, p: 'PLxXOH1KX3L9y1U4fv-ErFf_6Va_Uc8w-N' },
                        { t: 'Танька і Володька', s: [['2 сезон', 'PLxXOH1KX3L9zoLtuoTUGG8zf3Vjxc6KCi'], ['3 сезон', 'PLxXOH1KX3L9yx4tL2rGunlSnYM7j2modB'], ['4 сезон', 'PLxXOH1KX3L9zW4E_f70LbtYGPTJXdbBHX']] },
                        { t: 'Бункер', p: 'PLxXOH1KX3L9yX4UZBGLDuISa9R8MRUL12' },
                        { t: 'Останній москаль', tv: 66363, p: 'PLxXOH1KX3L9zQY1wIDikh1npWI05ghOVA' },
                        { t: 'Недотуркані', tv: 101297, p: 'PLxXOH1KX3L9yZ3OMsA0nhttfFvoFwakDp' },
                        { t: 'Дім Бобринських', p: 'PLxXOH1KX3L9wh4vZo-yJbhOz5fg_bKQcX' },
                        { t: 'Татусі', p: 'PLxXOH1KX3L9xSbOvGl2qouX2keB0YTqUW' },
                        { t: 'Мамочки', p: 'PLxXOH1KX3L9zHMIxIB686gph7aqxtwOsB' },
                        { t: '100 тисяч хвилин разом', tv: 119102, p: 'PLxXOH1KX3L9xf0YdQcwiEtffOd6gYdyBj' },
                        { t: 'Готель Галіція', tv: 292386, p: 'PLxXOH1KX3L9xR60q0suwrSJM5dAw8jNPw' },
                        { t: 'Шерлок', p: 'PLxXOH1KX3L9zDM7PTGPixSNX4BSRqV26i' },
                        { t: 'Родичі', tv: 333317, p: 'PLxXOH1KX3L9xG6UuOPe7csCm4hIDNPxW4' },
                        { t: 'Небесні родичі', tv: 135618, p: 'PLxXOH1KX3L9zT6ZsnsbtYuiILIYGsBhGU' },
                        { t: 'Байки Митяя', tv: 68499, p: 'PLxXOH1KX3L9xofzHeF5TyeQeRZDUelOmL' },
                        { t: 'Між нами, дівчатами', p: 'PLxXOH1KX3L9zw6dr_oTAmhIj6NYB9Y2ZZ' },
                        { t: 'Шукаю дружину з дитиною', tv: 120679, p: 'PLxXOH1KX3L9yAM8CasgBkyeVMxbAbxOzL' },
                        { t: 'Мишоловка для кота', tv: 255993, p: 'PLxXOH1KX3L9zOgjV2waEpEVmLgA6yZol5' },
                        { t: 'Скарби', tv: 316186, p: 'PLxXOH1KX3L9xOa2Jl8k3lPm6yl2EzBSQd' },
                        { t: 'Зворотний напрямок', tv: 301860, p: 'PLxXOH1KX3L9wYNcUC7-mCirbx-inm6vgi' }
                    ]
                },
                {
                    title: 'Мультфільми', kind: 'cartoon', items: [
                        { t: 'Казкова Русь', s: [['1 сезон', 'PLtk66NJQmYgXWyDlAzinvpKpaRXblAStF'], ['2 сезон', 'PLtk66NJQmYgXmujWvzf5HlpPpWuNfjPqi'], ['3 сезон', 'PLtk66NJQmYgXCzZSSUXCrn8Mf9kI3_2j8'], ['4 сезон', 'PLtk66NJQmYgWtoF6QkisBff4mgBu-uu1F'], ['5 сезон', 'PLtk66NJQmYgWQBLy1BaqAL7fjs7ziq97p'], ['6 сезон', 'PLtk66NJQmYgVJMZESnMWNXa_o4yYV6hQZ'], ['7 сезон', 'PLtk66NJQmYgVGglrCpsEjbzStksXOWKBF'], ['8 сезон', 'PLtk66NJQmYgWjvh_r-AkDSABafrV9_rAt']] },
                        { t: 'Сватики', p: 'PLxXOH1KX3L9xNBiW4fE2udoifcvQqs0ee' },
                        { t: 'Крихітка Кро', p: 'PLtk66NJQmYgX11QIX4em9qN45FIzWIf0d' },
                        { t: 'Мульти Барбара', p: 'PLtk66NJQmYgV20fjjaVoFMFbXETWqA8_A' },
                        { t: 'Свинка Шмепа', p: 'PLxXOH1KX3L9wpxx2q278Hq3l9iR2Fbovn' },
                        { t: 'Усі мультфільми студії', p: 'PLtk66NJQmYgVQiUhWtDw23w5HTKgcDzAN' },
                        { t: 'Гуллівер повертається', q: 'Гуллівер повертається', m: 'movie' }
                    ]
                },
                {
                    title: 'Фільми', kind: 'movie', items: [
                        { t: 'Повнометражні фільми на YouTube', p: 'PLxXOH1KX3L9zp-fVrxxiutkvWOI9n-R2Y' },
                        { t: 'Ржевський проти Наполеона', q: 'Ржевский против Наполеона', m: 'movie' },
                        { t: '8 перших побачень', q: '8 первых свиданий', m: 'movie' },
                        { t: '8 нових побачень', q: '8 новых свиданий', m: 'movie' },
                        { t: 'Я, ти, він, вона', q: 'Я, ты, он, она', m: 'movie', y: 2018 }
                    ],
                    tmdb: { company: 'Kvartal 95', method: 'movie', nogenre: 16 }
                }
            ]
        },
        {
            id: 'diesel',
            name: 'Дизель Студіо',
            short: 'Д',
            tagline: 'Дизель Шоу, На трьох, Вижити за будь-яку ціну',
            colors: ['#2193b0', '#1c3f94'],
            news: 'UUjkpITUKrPHdKa5Jkk7X8gw',
            collections: [
                {
                    title: 'Шоу', kind: 'show', items: [
                        { t: 'Дизель Шоу — найкращі номери', p: 'PLegxPLa2fca5KHTke5YoY1cSrpFTxMcuA' },
                        { t: 'Дизель Студіо — усі відео', p: 'UUjkpITUKrPHdKa5Jkk7X8gw' },
                        { t: 'Dizel Night', p: 'PLYVyAcyIqGG38IDenWf6d50nkcQg2iwX8' },
                        { t: 'Сімейні приколи', p: 'PLYVyAcyIqGG0PVkYMALS3jqkmNewfxnz_' },
                        { t: 'Український гумор', p: 'PLegxPLa2fca4lqlCcEGXAiju7y0Ipslpy' },
                        { t: 'Дизель Новини', p: 'PLegxPLa2fca4Jl0152gxMNvKF-M0t4YUo' }
                    ]
                },
                {
                    title: 'Серіали', kind: 'series', items: [
                        { t: 'На трьох', s: [['1 сезон', 'PL6fbakGE22P8x4gEt0SSK88E5RWK7wHaI'], ['2 сезон', 'PL6fbakGE22P_FA0qMX44FbRu8FcWpfVez'], ['3 сезон', 'PL6fbakGE22P8boP3OSb4rN02hjJAn2iIV'], ['5 сезон', 'PL6fbakGE22P-6wKlIos5M7NHAKC8VSJ3L'], ['6 сезон', 'PL6fbakGE22P8olmIlzDQ3ZT-ca_8qqfPb'], ['7 сезон', 'PLegxPLa2fca71b_BkmdUYl4r19jwsFFa4'], ['8 сезон', 'PL6fbakGE22P_fjLH_PQp_hY6lbWSkvrh-'], ['9 сезон', 'PL6fbakGE22P8plkr0c-yMayV4FMtNiqnj'], ['10 сезон', 'PL6fbakGE22P-t5R9S14lmiCC5o2WTO6Lf'], ['11 сезон', 'PL6fbakGE22P9UWTKF3RYLHxYzAR7PQGZA'], ['12 сезон', 'PL6fbakGE22P8mnJl6nqdd8W_uD0HwgCrM']] },
                        { t: 'Вижити за будь-яку ціну', s: [['1 сезон', 'PLegxPLa2fca777w4xAG5vPym_PyXZZk4l'], ['2 сезон', 'PLegxPLa2fca5DFwjYerDYdyWYo-o6jPmG'], ['3 сезон', 'PLegxPLa2fca42vk_o4oUCfl6KtBUqNXuv'], ['4 сезон', 'PL6fbakGE22P_NUV5PBvzSpg2TAfroyX7Z']] },
                        { t: 'МедФак', p: 'PLegxPLa2fca5YVPcQ3sjNe8RpocBpz8kA' },
                        { t: 'Папаньки', tv: 292490, p: 'PLegxPLa2fca7wwjHPftt1ns6HbRIJwVm_' },
                        { t: 'Очевидець', p: 'PLegxPLa2fca4iskiLAX36O2TL64Gir1L8' },
                        { t: 'На трьох — СТО приколи', p: 'PL6fbakGE22P8WlgUXhV6DHXDucmt1GAyv' }
                    ]
                },
                {
                    title: 'Фільми', kind: 'movie', items: [],
                    tmdb: { company: 'Diesel Studio', method: 'movie' }
                }
            ]
        },
        {
            id: 'mama',
            name: 'Мамахохотала',
            short: 'МХ',
            tagline: 'Шоу, стендап, концерти та серіали',
            colors: ['#ff5f6d', '#c2187a'],
            news: 'UUblkUWxSdBK28Zk3OhBL7xQ',
            collections: [
                {
                    title: 'Шоу', kind: 'show', items: [
                        { t: 'Мамахохотала Шоу', p: 'PLkju-SMIVkPhmtf9N1zNGMfCeEKCZNlRg' },
                        { t: 'Новий сезон', p: 'PLkju-SMIVkPhy2cQwLnloT85wiWTsSRL6' },
                        { t: 'Мамахихотала Шоу 2021', p: 'PLkju-SMIVkPi3aS_1WtAp-ln91BRM5JUZ' },
                        { t: '60 найкращих номерів', p: 'PLkju-SMIVkPg0vWcH_MN748sO-MaYMfB8' },
                        { t: 'Стендап Мамахохотала', p: 'PLkju-SMIVkPgjNwGYpfF24Jb8dptMOxOM' },
                        { t: 'Новорічний концерт 2026', p: 'PLkju-SMIVkPjKFP_gt4hMD5vGvrCeiIiw' },
                        { t: 'Небезпечна передача', p: 'PLkju-SMIVkPhVtRpdV33ReB3BpKgee5Ff' },
                        { t: 'Небезпечна зона', p: 'PLkju-SMIVkPheOQZ8xI5gvTG15N2SiETY' },
                        { t: 'БЕZOOMНІ', p: 'PLkju-SMIVkPiXtgRPUdMemtzhPOr_qUQ_' }
                    ]
                },
                {
                    title: 'Серіали', kind: 'series', items: [
                        { t: 'Прибулець', tv: 243158, p: 'PLG-Ev4aT1exyIiWkRwx40GUnEx31O2bgh' },
                        { t: 'Нова поліція', p: 'PLkju-SMIVkPhTVIn-wg-Q5vdnt6NH9UYc' },
                        { t: 'Касирка Люба', p: 'PLkju-SMIVkPhgIJQCkuer67BTznAZuihZ' }
                    ]
                }
            ]
        },
        {
            id: 'standup',
            name: 'Стендап та імпровізація',
            short: 'SU',
            tagline: 'Живий гумор без сценарію',
            colors: ['#11998e', '#0b5e57'],
            news: 'UUwuzITdbxPSG_9PakpsKNwQ',
            collections: [
                {
                    title: 'Шоу', kind: 'show', items: [
                        { t: 'Підпільний Стендап', p: 'UUwuzITdbxPSG_9PakpsKNwQ' },
                        { t: 'Improv Live Show', p: 'UUNnqx-sh1_9PYguijPsvbtg' },
                        { t: 'Країна У', tv: 68503, p: 'UU6Z5pS_Csoon7pOvbJpxeHA' }
                    ]
                }
            ]
        },
        {
            id: 'novyi',
            name: 'Новий канал',
            short: 'Н',
            tagline: 'Вар\'яти, Хто зверху?, VIP Тернопіль, Київ вдень та вночі',
            colors: ['#7b2ff7', '#3a0ca3'],
            news: 'UUAptZHV2-xkB4GJGgSKRsHQ',
            collections: [
                {
                    title: 'Шоу', kind: 'show', items: [
                        { t: 'Вар\'яти', p: 'PLdEJCePEX576G4f1b1Krwp0FfAyoiglY2' },
                        { t: 'Хто зверху?', tv: 54941, s: [['2019', 'PLdEJCePEX576jW1MkKUeuI4J4i80a3vrl'], ['8 сезон', 'PLdEJCePEX575GIWl7wrk7iIB4rrm3HvnO'], ['2020', 'PLdEJCePEX577L3hNgrj7EoxWcr49UO0hF'], ['2021', 'PLdEJCePEX574jMvWk3hypBovZ4nZ3xvjT']] },
                        { t: 'VIP Тернопіль 2025', p: 'PLdEJCePEX575Fp8RgbnX-iROdXVOwXqgO' },
                        { t: 'Розсміши коміка по-новому', p: 'PLdEJCePEX575zCL2wX9eDiVG_6keoFgUP' },
                        { t: 'Де логіка? 1 сезон', p: 'PLdEJCePEX577du7j5PwSfaNcOLYXARHBB' },
                        { t: 'Діти проти зірок', s: [['1 сезон', 'PLdEJCePEX5771tPFC64T3SIBo-otpcF5w'], ['2 сезон', 'PLdEJCePEX576KiZKRWhlfGNwwA1h3vKJI'], ['3 сезон', 'PLdEJCePEX575GbTZf8nm4di1F2husMnZp']] },
                        { t: 'Від пацанки до панянки', p: 'PLdEJCePEX575Oy76adWhHcLwnT3twhhxz' }
                    ]
                },
                {
                    title: 'Серіали', kind: 'series', items: [
                        { t: 'Київ вдень та вночі', tv: 197108, p: 'PLdEJCePEX576uSPwiV3cRZWJCOgnBtsoc' },
                        { t: 'Серця трьох — 3 сезон', p: 'PLdEJCePEX575Bhwm0yMmHFXlpCZJmXe7o' }
                    ]
                }
            ]
        },
        {
            id: 'oneplus',
            name: 'Серіали 1+1 і ТЕТ',
            short: '1+1',
            tagline: 'Комедії, драми та детективи',
            colors: ['#e63946', '#7a0c18'],
            news: 'UUfjRIKGwl6x6rTJq1M5imbw',
            collections: [
                {
                    title: 'Комедії', kind: 'series', items: [
                        { t: 'СидОренки-СидорЕнки', s: [['1 сезон', 'PLnTiu_mbcH73TcTf1HB2QYPAJ107tSrkA'], ['2 сезон', 'PLYMJjo2Eu1A0']] },
                        { t: 'Великі Вуйки', tv: 94753, p: 'PLnTiu_mbcH70eNd7P6wgQZfxt_K51oAMh' },
                        { t: 'Зозулі', p: 'PLnTiu_mbcH70ElbDj51K7glZW-lhfXAn7' },
                        { t: 'Євродиректор', p: 'PLnTiu_mbcH732s2Q6EwE5wrrS-JHqdTIi' },
                        { t: 'Встигнути до 30', tv: 239628, p: 'PLnTiu_mbcH73F60Crx7ckCK9nhcAFI8SH' },
                        { t: 'Батько рулить', tv: 231388, p: 'PLG-Ev4aT1exwmOLXDpLJaWzQIFEAcyc_J' },
                        { t: 'Село на мільйон', tv: 69025, p: 'PLnTiu_mbcH72CVV2yRm_4fUO-JWPYjgZE' },
                        { t: 'Козирне місце', p: 'PLaI2uV7ANBTk' },
                        { t: 'Сталеві нерви', p: 'PLnTiu_mbcH72NjoF61BL596E73TlVAc8-' }
                    ]
                },
                {
                    title: 'Драми та детективи', kind: 'series', items: [
                        { t: 'Школа', s: [['1 сезон', 'PLnTiu_mbcH73gcDfwca4icFQ2DQlZA4EU'], ['Недитячі ігри', 'PLnTiu_mbcH70Ezd0a3RBSeEKR3URquf-s'], ['Випускний', 'PLnTiu_mbcH70moqknYJnSG7oDxXZ55DST']] },
                        { t: 'Жіночий лікар. Нове життя', tv: 261125, s: [['1 сезон', 'PLnTiu_mbcH71wbC078uMUi-ea2kwTt3mG'], ['2 сезон', 'PLnTiu_mbcH73XDQtBE8NY1eh52KPX-jFa']] },
                        { t: 'Центральна лікарня', tv: 241668, p: 'PLnTiu_mbcH70JT9pKbMKvUzA5E-qrShBI' },
                        { t: 'Різниця у віці', tv: 155650, p: 'PLnTiu_mbcH70C5hJ9v1_gafg473rqktSj' },
                        { t: 'Парочка слідчих', tv: 286700, s: [['1 сезон', 'PLnTiu_mbcH70e9waIetZFDGbq-ygnfJ3z'], ['2 сезон', 'PLV8Rd480fI5U']] },
                        { t: 'Учениця Мольфара', s: [['1 сезон', 'PLAdXHz1oWbvk'], ['2 сезон', 'PLEZjrYqgsMPI']] },
                        { t: 'Ловець снів', p: 'PLf9rWY_RtblM' },
                        { t: 'Хід коня', p: 'PLnTiu_mbcH70Poonpxjy9Hq8C3gsR9hFi' }
                    ]
                }
            ]
        },
        {
            id: 'ictv',
            name: 'Серіали ICTV',
            short: 'ICTV',
            tagline: 'Пес, Марк + Наталка, Дільничний з ДВРЗ, Копи на роботі',
            colors: ['#0077b6', '#03045e'],
            news: 'UUIvK29pbSwtcyTzutaxu6IA',
            collections: [
                {
                    title: 'Комедії', kind: 'series', items: [
                        { t: 'Марк + Наталка', p: 'PLTKh0HOar-jWIZ1NrN8S2ilKcJYPsqdxk' },
                        { t: 'Копи на роботі', tv: 208162, p: 'PLTKh0HOar-jXz7R3m2Zedj4TadKyl4NY9' },
                        { t: 'Юрчишини — 2 сезон', p: 'PLTKh0HOar-jUsYdYNIzuDUOEbHAsecBvt' },
                        { t: 'Дільничний з ДВРЗ', tv: 247781, s: [['1 сезон', 'PLTKh0HOar-jV3Zi6iElUBBub3GawxIbUE'], ['2 сезон', 'PLTKh0HOar-jUsHrZb8HXlveHzLh9Wg6BG'], ['3 сезон', 'PLTKh0HOar-jVQdod-5oJ03Y3DZUE2Fyml']] },
                        { t: 'Майор Сковорода', tv: 330381, p: 'PLTKh0HOar-jXG6B9aQ-QVsINe0o4bGC2Q' },
                        { t: 'Коп з минулого', tv: 329442, s: [['1 сезон', 'PLTKh0HOar-jWD5qn3WV_Xnz6lD9tESpYZ'], ['Усі сезони', 'PLWXQe1ZWERBQ']] }
                    ]
                },
                {
                    title: 'Детективи', kind: 'series', items: [
                        { t: 'Пес', tv: 83611, s: [['2 сезон', 'PLTKh0HOar-jVvspY5X9V91rUwM65bbkld'], ['3 сезон', 'PLTKh0HOar-jUE5Ut4jyS33EbtKggyPWQ6'], ['5 сезон', 'PLTKh0HOar-jVpYuNMqIhGOJM4f-UGPfIM'], ['6 сезон', 'PLTKh0HOar-jXZo1_idF_M7zeklW9ItVgX']] },
                        { t: 'Відділ 44', p: 'PLTKh0HOar-jWh8Bm3BnDBG8k3aHvoumux' },
                        { t: 'Розтин покаже', tv: 86651, s: [['1 сезон', 'PLTKh0HOar-jWmY_26vWkx5ZLTwJX9VvT-'], ['2 сезон', 'PLTKh0HOar-jU9SG2JTDrkKB-zUfuq9EGD']] },
                        { t: 'Морська поліція. Чорноморськ', tv: 302130, p: 'PLTKh0HOar-jWaQBCWhgMEJkWKeMu8iUtm' },
                        { t: 'Слідаки', tv: 242564, p: 'PLTKh0HOar-jV5kUpLxb6snff7zK-N0iXZ' },
                        { t: 'Майор і магія', p: 'PLTKh0HOar-jUYa94vAltZwbQ_7sFqHcEA' }
                    ]
                }
            ]
        },
        {
            id: 'stb',
            name: 'СТБ. Серіали',
            short: 'СТБ',
            tagline: 'Кріпосна, Лікарі, Просто Надія та мелодрами',
            colors: ['#d6006d', '#5a0a3c'],
            news: 'UUN1tlELysIAlqHKV8k8QX9g',
            collections: [
                {
                    title: 'Серіали', kind: 'series', items: [
                        { t: 'Кріпосна', tv: 110180, s: [['1 сезон', 'PL3rV8DRTZCZVJJoQKIiyXP1yqm9mTi-C_'], ['2 сезон', 'PL3rV8DRTZCZXJZtglVxnCs_7UrYpSafJb']] },
                        { t: 'Лікарі', tv: 330885, p: 'PL3rV8DRTZCZX_sl859G4welm20SeCh5Q-' },
                        { t: 'Просто Надія', tv: 250442, p: 'PL3rV8DRTZCZWs0pJsm6Ct_5ke_U2HrNt6' },
                        { t: 'Лікарка Ковальчук — 3 сезон', tv: 99523, p: 'PL3rV8DRTZCZVIQLmXGtliv5WcWeYQSa3m' },
                        { t: 'Колір пристрасті', tv: 213818, p: 'PL3rV8DRTZCZXE37zmxMYVZ7PLHzGrkZrm' },
                        { t: 'Колір помсти', p: 'PL3rV8DRTZCZXM4RDcMIG2Vjh16HxWSrHK' },
                        { t: 'Слідча', tv: 288021, p: 'PL3rV8DRTZCZXhzoDclekMvQr7Q7Nwza6K' },
                        { t: 'Невірна', tv: 201277, p: 'PL3rV8DRTZCZXU9xgZzTonkUOnM7rxhlXJ' },
                        { t: 'Дві сестри', p: 'PL3rV8DRTZCZUpK0US6MT_5jrIbYwuXShs' }
                    ]
                },
                {
                    title: 'Фільми', kind: 'movie', items: [
                        { t: 'Фільми українською мовою', p: 'PL3rV8DRTZCZWVgMUxHTTzk4UEacTZX387' },
                        { t: 'Фільми про кохання', p: 'PL3rV8DRTZCZUfdIhXpKDrSg_wF7ZkNK85' },
                        { t: 'Новорічні фільми', p: 'PL3rV8DRTZCZXoDgSxmPAnEk4-G-OWcfMk' }
                    ]
                }
            ]
        },
        {
            id: 'cinema',
            name: 'Українське кіно',
            short: 'UA',
            tagline: 'Повнометражні фільми та класична анімація',
            colors: ['#ffb703', '#0057b7'],
            news: 'UUWSOthYP21QwEW0fI7vnzeA',
            collections: [
                {
                    title: 'Фільми', kind: 'movie', items: [
                        { t: 'Українські фільми', p: 'PLNFl0hb2DECPqqQBClRtYmppbCOCL1jmO' },
                        { t: 'Ще українські фільми', p: 'PLNFl0hb2DECPoJX_wDqtxef5jPXgdSo0Z' },
                        { t: 'Фільми про кохання', p: 'PLNFl0hb2DECMJWJZ3W99riKEQo0huDc2o' },
                        { t: 'На Різдво і Новий рік', p: 'PLNFl0hb2DECOkssKFgaqynQ6S9ej0pOp-' }
                    ]
                },
                {
                    title: 'Серіали', kind: 'series', items: [
                        { t: 'Українські серіали', p: 'PLNFl0hb2DECP6F7mrzGV0C9SE7kOM2cSp' },
                        { t: 'За вітриною', p: 'PLNFl0hb2DECOUW62r3bk9kYj1sSj_nfQw' }
                    ]
                },
                {
                    title: 'Мультфільми', kind: 'cartoon', items: [
                        { t: 'Шедеври української анімації', p: 'PLWvRSf3ihEDhWFvgVwWVvBaioq95THHzN' },
                        { t: 'Мультфільми українською', p: 'PLWvRSf3ihEDjN91aSWOJN-D3TuQWOQ2Af' },
                        { t: 'Анімація 1970-х', p: 'PLWvRSf3ihEDivpwxC3yWBLE5S8K2amAxO' },
                        { t: 'Анімація 1980-х', p: 'PLWvRSf3ihEDjt6YKE8Leb_zgqjoKUlnum' },
                        { t: 'Лялькова анімація', p: 'PLWvRSf3ihEDheC2jmcWStfwpcIMAj80BY' }
                    ]
                }
            ]
        },
        {
            id: 'world',
            name: 'Світові хіти',
            short: '★',
            tagline: 'Найпопулярніші серіали з каталогу',
            colors: ['#434343', '#1a1a1a'],
            collections: [
                {
                    title: 'Серіали', kind: 'series', items: [
                        { t: 'Гра престолів', q: 'Game of Thrones', m: 'tv' },
                        { t: 'Дім Дракона', q: 'House of the Dragon', m: 'tv' },
                        { t: 'Друзі', q: 'Friends', m: 'tv' },
                        { t: 'Офіс', q: 'The Office', m: 'tv' },
                        { t: 'Бруклін 9-9', q: 'Brooklyn Nine-Nine', m: 'tv' },
                        { t: 'Теорія великого вибуху', q: 'The Big Bang Theory', m: 'tv' }
                    ]
                }
            ]
        }
    ];

    /* ==================================================================
     * КОМІКИ (список складено вручну; порядок = порядок у ряду)
     * tmdb — id людини у TMDB: звідти беруться фото, фільми та серіали
     * shows — 'студія:Назва' з каталогу вище або окремий елемент { t, p | s }
     * channel — власний YouTube-канал (логотип, якщо немає фото)
     * ================================================================== */
    var COMICS = [
        { name: 'Євген Кошовий', role: 'Квартал 95', tmdb: 1018835, shows: ['kvartal:Вечірній Квартал — повні випуски', 'kvartal:Чисто News', 'kvartal:Слуга народу'] },
        { name: 'Олена Кравець', role: 'Квартал 95', tmdb: 1722846, shows: ['kvartal:Вечірній Квартал — повні випуски', 'kvartal:Жіночий Квартал', 'kvartal:Слуга народу'] },
        { name: 'Юрій Ткач', role: 'Квартал 95', tmdb: 1688973, shows: ['kvartal:Одного разу під Полтавою', 'kvartal:Готель Галіція', 'standup:Країна У', 'kvartal:Вечірній Квартал — повні випуски'] },
        { name: 'Вікторія Булітко', role: 'Дизель Шоу', tmdb: 2463733, shows: ['diesel:Дизель Шоу — найкращі номери', 'kvartal:Байки Митяя'] },
        { name: 'Василь Байдак', role: 'Стендап', tmdb: 4151700, channel: 'UCDJv3_4ptPjgHSWJ_f30KaA', shows: [{ t: 'Український стендап', p: 'PLkblArNzUTlxRq-Ah6Wte_FLDSeok9jtV' }, { t: 'Цейво подкаст', s: [['1 сезон', 'PLkblArNzUTly2eE84BwRU7xDNbgd9AyEB'], ['2 сезон', 'PLkblArNzUTlyt9mHKjdvJm31m1vmL8KY5']] }] },
        { name: 'Антон Тимошенко', role: 'Стендап', tmdb: 3656713, shows: ['standup:Підпільний Стендап'] },
        { name: 'Сергій Притула', role: 'Вар\'яти', tmdb: 1261201, shows: ['novyi:Вар\'яти', { t: 'Сергій Притула у «Вар\'яти-шоу»', p: 'PLtaCSRdfmTUjndJUpiKjRnyR7sY8R8DNx' }, 'novyi:Хто зверху?'] },
        { name: 'Андрій Данилко', role: 'Вєрка Сердючка', tmdb: 813882, shows: [] },
        { name: 'Єгор Крутоголов', role: 'Дизель Шоу', tmdb: 4335388, shows: ['diesel:Дизель Шоу — найкращі номери', 'diesel:На трьох', 'diesel:Папаньки'] },
        { name: 'Олександр Пікалов', role: 'Квартал 95', tmdb: 1722874, shows: ['kvartal:Вечірній Квартал — повні випуски', 'kvartal:Слуга народу'] },
        { name: 'Ірина Сопонару', role: 'Країна У', tmdb: 1688972, shows: ['kvartal:Одного разу під Полтавою', 'kvartal:Готель Галіція', 'standup:Країна У'] },
        { name: 'Віктор Гевко', role: 'Країна У', tmdb: 1688974, shows: ['kvartal:Одного разу під Полтавою', 'kvartal:Танька і Володька', 'kvartal:Готель Галіція', 'standup:Країна У'] },
        { name: 'Тарас Стадницький', role: 'Країна У', tmdb: 2977484, shows: ['standup:Країна У', 'kvartal:Готель Галіція'] },
        { name: 'Олег Іваниця', role: 'Дизель Шоу', tmdb: 1314502, shows: ['diesel:Дизель Шоу — найкращі номери'] },
        { name: 'Яна Глущенко', role: 'Дизель Шоу', tmdb: 2379515, shows: ['diesel:Дизель Шоу — найкращі номери'] },
        { name: 'Назар Задніпровський', role: 'Комедійний актор', tmdb: 2143247, shows: [] },
        { name: 'Володимир Жогло', role: 'Вар\'яти', tmdb: 6603811, shows: ['novyi:Вар\'яти', { t: 'Володимир Жогло у «Вар\'яти-шоу»', p: 'PLtaCSRdfmTUhOy22a4vVY5-hK906RIau9' }] },
        { name: 'Юрій Великий', role: 'Пародист', tmdb: 5846777, channel: 'UCwDF_86MbmsQp7cBtgIflJg', shows: [{ t: 'Сміємось — отже, не здаємось', p: 'PLxo5kyp72KUST4KsYrdGJyHEC_1HA9HNX' }, { t: 'Легендарні пародії', p: 'PLxo5kyp72KUQs6-HZcVsJn9rDX__-EqoP' }] },
        { name: 'Степан Казанін', role: 'Квартал 95', tmdb: 5125545, shows: ['kvartal:Вечірній Квартал — повні випуски', 'standup:Improv Live Show'] },
        { name: 'Євген Сморигін', role: 'Дизель Шоу', tmdb: 6676459, shows: ['diesel:Дизель Шоу — найкращі номери', 'diesel:На трьох'] },
        { name: 'Олександр Бережок', role: 'Дизель Шоу', tmdb: 6679846, shows: ['diesel:Дизель Шоу — найкращі номери', 'diesel:На трьох'] },
        { name: 'Євген Гашенко', role: 'Дизель Шоу', tmdb: 6679958, shows: ['diesel:Дизель Шоу — найкращі номери'] },
        { name: 'Марина Поплавська', role: 'Дизель Шоу · 1970–2018', tmdb: 6680767, shows: ['diesel:Дизель Шоу — найкращі номери'] },
        { name: 'Володимир Зеленський', role: 'Квартал 95 · до 2019', tmdb: 139459, shows: ['kvartal:Вечірній Квартал — повні випуски', 'kvartal:Слуга народу'] }
    ];

    /* Ряд «Топ шоу» на початку сторінки */
    var TOP_SHOWS = ['kvartal:Ігри Приколів', 'kvartal:Вечірній Квартал — повні випуски', 'diesel:Дизель Шоу — найкращі номери', 'mama:Мамахохотала Шоу', 'standup:Країна У', 'novyi:Вар\'яти', 'kvartal:Ліга Сміху', 'novyi:VIP Тернопіль 2025', 'diesel:На трьох', 'novyi:Розсміши коміка по-новому', 'kvartal:Чисто News', 'standup:Improv Live Show'];

    /* 'студія:Назва' → { it, st } */
    function resolveItem(ref) {
        if (typeof ref !== 'string') return { it: ref, st: null };
        var pos = ref.indexOf(':'), st = findStudio(ref.slice(0, pos)), title = ref.slice(pos + 1), found = null;
        st.collections.forEach(function (c) { c.items.forEach(function (it) { if (it.t === title) found = it; }); });
        return found ? { it: found, st: st } : null;
    }

    /* ------------------------------ стилі ------------------------------ */

    var CSS = [
        '.ss-page{padding:0 0 3em}',
        '.ss-hero{position:relative;margin:0 1.5em 2em;padding:2.2em 2.4em;border-radius:1.6em;overflow:hidden;',
        '  background:linear-gradient(120deg,#ff5f6d 0%,#fc4a1a 35%,#1c3f94 100%)}',
        '.ss-hero__title{font-size:2.8em;font-weight:800;line-height:1.1}',
        '.ss-hero__sub{font-size:1.2em;margin-top:.5em;opacity:.85;max-width:40em}',
        '.ss-hero__chips{margin-top:1.2em}',
        '.ss-chip{display:inline-flex;align-items:center;padding:.35em 1.1em .35em .35em;vertical-align:top;margin:0 .7em .6em 0;border-radius:3em;background:rgba(0,0,0,.3);font-size:1.1em}',
        '.ss-chip.focus{background:#fff;color:#000}',
        '.ss-chip__logo,.ss-studio__badge{position:relative;overflow:hidden;color:#fff}',
        '.ss-chip__logo{width:2.6em;height:2.6em;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;margin-right:.7em;flex-shrink:0}',
        '.ss-chip__logo img,.ss-studio__badge img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}',

        '.ss-studio{margin-bottom:1.5em}',
        '.ss-studio__head{display:flex;align-items:center;padding:0 1.5em;margin-bottom:1em}',
        '.ss-studio__badge{width:4em;height:4em;border-radius:50%;display:flex;align-items:center;justify-content:center;',
        '  font-weight:800;font-size:1.2em;margin-right:.9em;flex-shrink:0;box-shadow:0 .3em 1em rgba(0,0,0,.35)}',
        '.ss-studio__name{font-size:1.9em;font-weight:800;line-height:1.1}',
        '.ss-studio__tag{font-size:1em;opacity:.6;margin-top:.2em}',

        '.ss-line{margin-bottom:1.4em}',
        '.ss-line__title{font-size:1.3em;font-weight:600;padding:0 1.15em;margin-bottom:.6em;opacity:.9}',
        '.ss-line .scroll__body{white-space:nowrap;padding:.6em 0}',
        '.ss-line .scroll__body > *{display:inline-block;vertical-align:top;white-space:normal}',

        '.ss-tile{position:relative;width:17em;height:9.5em;margin-right:1em;border-radius:1.2em;overflow:hidden;',
        '  box-shadow:0 .4em 1.2em rgba(0,0,0,.35);transition:transform .2s}',
        '.ss-tile__ico{position:absolute;right:-.4em;top:-.4em;width:6em;height:6em;opacity:.25}',
        '.ss-tile__ico svg{width:100%;height:100%}',
        '.ss-tile__logo{position:absolute;left:1.2em;top:1em;width:2.8em;height:2.8em;border-radius:50%;object-fit:cover}',
        '.ss-tile__body{position:absolute;left:1.2em;right:1.2em;bottom:1em}',
        '.ss-tile__title{font-size:1.7em;font-weight:800}',
        '.ss-tile__count{font-size:1em;opacity:.85;margin-top:.15em}',

        '.ss-card{width:20em;margin-right:1em;transition:transform .2s}',
        '.ss-card__img{position:relative;width:100%;height:11.25em;border-radius:1em;overflow:hidden;background:rgba(255,255,255,.06)}',
        '.ss-card__img img{width:100%;height:100%;object-fit:cover;display:block}',
        '.ss-card__badge{position:absolute;right:.5em;bottom:.5em;padding:.2em .6em;border-radius:.5em;background:rgba(0,0,0,.75);font-size:.9em}',
        '.ss-card__foot{display:flex;align-items:flex-start;margin-top:.7em}',
        '.ss-card__text{min-width:0;flex:1}',
        '.ss-card__logo{width:2.6em;height:2.6em;border-radius:50%;object-fit:cover;margin-right:.7em;flex-shrink:0}',
        '.ss-card__noimg{position:absolute;left:0;top:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;',
        '  text-align:center;padding:1em;font-size:1.3em;font-weight:700}',
        '.ss-card__title{font-size:1.1em;font-weight:600;line-height:1.3;max-height:2.6em;overflow:hidden}',
        '.ss-card__meta{font-size:.9em;opacity:.55;margin-top:.25em}',

        '.ss-card--poster{width:11em}',
        '.ss-card--poster .ss-card__img{height:16.5em}',

        '.ss-comic{width:11em;margin-right:1.2em;text-align:center;transition:transform .2s}',
        '.ss-comic__photo,.ss-person__photo{position:relative;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center;',
        '  font-weight:800;color:#fff;background:linear-gradient(135deg,#fc4a1a,#1c3f94)}',
        '.ss-comic__photo{width:9.6em;height:9.6em;margin:0 auto .8em}',
        '.ss-comic__photo span,.ss-person__photo span{font-size:2.6em}',
        '.ss-comic__photo img,.ss-person__photo img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:center 20%}',
        '.ss-comic__name{font-size:1.1em;font-weight:600;line-height:1.25}',
        '.ss-comic__role{font-size:.9em;opacity:.55;margin-top:.2em}',
        '.ss-comic.focus{transform:scale(1.05)}',
        '.ss-comic.focus .ss-comic__photo{box-shadow:0 0 0 .22em #fff}',
        '.ss-grid .ss-comic{width:calc(16.6% - 1.2em)}',
        '.ss-person{display:flex;align-items:center;padding:1.5em 1.5em 2em}',
        '.ss-person__photo{width:13em;height:13em;margin-right:2em;flex-shrink:0}',
        '.ss-person__name{font-size:2.8em;font-weight:800;line-height:1.1}',
        '.ss-person__role{font-size:1.2em;opacity:.65;margin:.4em 0 1em}',
        '.ss-chip--text{padding:.35em 1.3em;min-height:3.3em;box-sizing:border-box;vertical-align:top;background:rgba(255,255,255,.14)}',
        '.ss-hero .ss-chip--text{background:rgba(0,0,0,.3)}',
        '.ss-chip--text svg{width:1.3em;height:1.3em;margin-right:.6em;flex-shrink:0}',
        '.ss-chip--on{box-shadow:inset 0 0 0 .15em #fff}',
        '.ss-chip.ss-chip--text.focus{background:#fff;color:#000}',
        '.ss-note{padding:1em 1.5em;font-size:1.2em;opacity:.7}',
        '@media (max-width:767px){.ss-grid .ss-comic{width:calc(33.3% - 1.2em)}.ss-person__photo{width:8em;height:8em;margin-right:1.2em}.ss-person__name{font-size:2em}}',

        '.ss-tile.focus,.ss-card.focus{transform:scale(1.05)}',
        '.ss-tile.focus{box-shadow:0 0 0 .22em #fff,0 .6em 1.6em rgba(0,0,0,.5)}',
        '.ss-card.focus .ss-card__img{box-shadow:0 0 0 .22em #fff}',

        '.ss-grid{display:flex;flex-wrap:wrap;padding:1em 1.5em 3em}',
        '.ss-grid > *{margin-bottom:1.6em}',
        '.ss-grid .ss-card{width:calc(25% - 1em)}',
        '.ss-grid .ss-card--poster{width:calc(14.28% - 1em)}',
        '@media (max-width:767px){.ss-grid .ss-card{width:calc(50% - 1em)}.ss-grid .ss-card--poster{width:calc(33.3% - 1em)}}',
        '.ss-grid__head{display:flex;align-items:center;width:100%;margin-bottom:1em !important}',
        '.ss-grid__title{font-size:2.2em;font-weight:800}',
        '.ss-grid__sub{opacity:.6;font-size:1.1em;margin-top:.2em}',
        '.ss-grid__section{width:100%;font-size:1.4em;font-weight:700;margin:.6em 0 .4em !important;opacity:.85}'
    ].join('\n');

    var ICONS = {
        search: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 2a8 8 0 1 0 4.9 14.3l5.4 5.4 1.4-1.4-5.4-5.4A8 8 0 0 0 10 2Zm0 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12Z"/></svg>',
        youtube: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12c0 1.6.1 3.2.4 4.8.2.9.9 1.6 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.3-1.6.4-3.2.4-4.8s-.1-3.2-.4-4.8ZM10 15V9l5.2 3L10 15Z"/></svg>',
        show: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 2a4 4 0 0 1 4 4v6a4 4 0 1 1-8 0V6a4 4 0 0 1 4-4Zm7 10a7 7 0 0 1-6 6.9V22h-2v-3.1A7 7 0 0 1 5 12h2a5 5 0 0 0 10 0h2Z"/></svg>',
        series: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M21 6h-7.6l3.3-3.3-.7-.7L12 6 8 2l-.7.7L10.6 6H3a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2Zm0 14H3V8h18v12Z"/></svg>',
        cartoon: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM8.5 9a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm7 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM12 18c-2.6 0-4.8-1.6-5.6-4h11.2c-.8 2.4-3 4-5.6 4Z"/></svg>',
        movie: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V4h-4Z"/></svg>'
    };

    /* ------------------------------ helpers ------------------------------ */

    function apiKey() {
        return (Lampa.Storage.get(PLUGIN + '_yt_key', '') + '').trim() || DEFAULT_YT_KEY;
    }

    function readStore() {
        var s = Lampa.Storage.get(PLUGIN + '_cache', '{}');
        if (typeof s === 'string') { try { s = JSON.parse(s); } catch (e) { s = {}; } }
        return s || {};
    }

    function cacheGet(key, maxAge) {
        var v = readStore()[key];
        if (!v) return null;
        if (maxAge && (!v.time || Date.now() - v.time > maxAge)) return null;
        return v.data;
    }

    function cacheSet(key, data) {
        var s = readStore();
        s[key] = { time: Date.now(), data: data };
        Lampa.Storage.set(PLUGIN + '_cache', s);
    }

    function ytUrl(method, params) {
        params.key = apiKey();
        var q = [];
        for (var k in params) q.push(k + '=' + encodeURIComponent(params[k]));
        return YT_API + method + '?' + q.join('&');
    }

    function tmdbUrl(path) {
        var url = path + (path.indexOf('?') >= 0 ? '&' : '?') + 'api_key=' + Lampa.TMDB.key() + '&language=' + Lampa.Storage.get('language', 'uk');
        return Lampa.TMDB.api(url);
    }

    function tmdbImg(path) {
        if (!path) return '';
        if (Lampa.TMDB.image) return Lampa.TMDB.image('t/p/w300' + path);
        return 'https://image.tmdb.org/t/p/w300' + path;
    }

    function esc(s) {
        return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
    }

    function decode(s) {
        var t = document.createElement('textarea');
        t.innerHTML = s;
        return t.value;
    }

    function plural(n, one, few, many) {
        var m10 = n % 10, m100 = n % 100;
        if (m10 === 1 && m100 !== 11) return n + ' ' + one;
        if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return n + ' ' + few;
        return n + ' ' + many;
    }

    function gradient(colors, angle) {
        return 'linear-gradient(' + (angle || 135) + 'deg,' + colors[0] + ',' + colors[1] + ')';
    }

    /* ------------------------------ відтворення ------------------------------
     * lampa   — рідний плеєр Lampa (він сам уміє програвати посилання YouTube)
     * android — застосунок YouTube на Android; на інших пристроях діє плеєр Lampa
     */
    function videoItem(v) {
        var item = {
            title: v.title,
            url: 'https://www.youtube.com/watch?v=' + v.id,
            youtube: true,
            thumbnail: v.img,
            icon: '<img class="size-youtube" src="' + esc(v.img) + '" />',
            template: 'selectbox_icon'
        };
        if (Lampa.Timeline && Lampa.Utils && Lampa.Utils.hash) item.timeline = Lampa.Timeline.view(Lampa.Utils.hash(PLUGIN + v.id));
        return item;
    }

    function playVideo(videos, i) {
        var mode = Lampa.Storage.get(PLUGIN + '_player', 'lampa');

        if (mode === 'android' && Lampa.Platform.is('android') && Lampa.Android && Lampa.Android.openYoutube) {
            return Lampa.Android.openYoutube(videos[i].id);
        }

        var list = videos.map(videoItem);
        Lampa.Player.play(list[i]);
        Lampa.Player.playlist(list);
    }

    function itemPlaylists(it) {
        if (it.p) return [it.p];
        if (it.s) return it.s.map(function (x) { return x[1]; });
        return [];
    }

    /* ------------------------------ дані ------------------------------ */

    /* Обкладинки й кількість відео для плейлистів (пакетами по 50) */
    var metaMem = null;

    function loadMeta(ids, done) {
        if (!metaMem) metaMem = cacheGet('meta2', CACHE_META) || {};
        var need = ids.filter(function (id) { return !metaMem[id]; });
        if (!need.length) return done(metaMem);

        var chunks = [];
        for (var i = 0; i < need.length; i += 50) chunks.push(need.slice(i, i + 50));
        var left = chunks.length;

        chunks.forEach(function (chunk) {
            new Lampa.Reguest().silent(ytUrl('playlists', { part: 'snippet,contentDetails', id: chunk.join(','), maxResults: 50 }), function (json) {
                (json.items || []).forEach(function (p) {
                    var th = p.snippet.thumbnails || {};
                    metaMem[p.id] = {
                        img: (th.maxres || th.standard || th.high || th.medium || th['default'] || {}).url || '',
                        count: p.contentDetails.itemCount || 0,
                        channel: p.snippet.channelId || '',
                        channelTitle: decode(p.snippet.channelTitle || '')
                    };
                });
                chunk.forEach(function (id) { if (!metaMem[id]) metaMem[id] = { img: '', count: 0 }; });
                if (--left === 0) { cacheSet('meta2', metaMem); done(metaMem); }
            }, function () {
                if (--left === 0) done(metaMem);
            });
        });
    }

    /* Логотипи: аватарки офіційних каналів, вантажаться з YouTube */
    var logoMem = null;

    function studioChannel(st) {
        return st.news ? 'UC' + st.news.slice(2) : '';
    }

    function logo(channel) {
        return (logoMem && logoMem[channel]) || '';
    }

    function loadLogos(meta, done) {
        if (!logoMem) logoMem = cacheGet('logos', CACHE_META * 7) || {};
        var need = [];
        var want = function (id) { if (id && !logoMem[id] && need.indexOf(id) < 0) need.push(id); };
        STUDIOS.forEach(function (st) { want(studioChannel(st)); });
        for (var k in meta) want(meta[k].channel);
        need = need.filter(function (id) { return !(id in logoMem); });
        if (!need.length) return done();
        var chunk = need.slice(0, 50);

        new Lampa.Reguest().silent(ytUrl('channels', { part: 'snippet', id: chunk.join(','), maxResults: 50 }), function (json) {
            (json.items || []).forEach(function (c) {
                var th = c.snippet.thumbnails || {};
                logoMem[c.id] = (th.medium || th.high || th['default'] || {}).url || '';
            });
            chunk.forEach(function (id) { if (!logoMem[id]) logoMem[id] = ''; });
            cacheSet('logos', logoMem);
            if (need.length > 50) loadLogos(meta, done);
            else done();
        }, function () { done(); });
    }

    function loadAll(ids, done) {
        loadMeta(ids, function (meta) { loadLogos(meta, function () { done(meta); }); });
    }

    /* Кругле лого студії; якщо картинки немає — короткий напис */
    function badgeEl(st, cls) {
        var el = $('<div class="' + cls + '"></div>').css('background', gradient(st.colors)).text(st.short || st.name.charAt(0));
        var src = logo(studioChannel(st));
        if (src) {
            var img = $('<img>');
            img.on('error', function () { img.remove(); });
            img.attr('src', src);
            el.append(img);
        }
        return el;
    }

    function parseVideos(json) {
        return (json.items || []).map(function (v) {
            var s = v.snippet || {};
            var th = s.thumbnails || {};
            return {
                id: s.resourceId && s.resourceId.videoId,
                title: decode(s.title || ''),
                date: (s.publishedAt || '').slice(0, 10).split('-').reverse().join('.'),
                img: (th.maxres || th.standard || th.high || th.medium || {}).url || ''
            };
        }).filter(function (v) {
            return v.id && v.img && v.title !== 'Private video' && v.title !== 'Deleted video';
        });
    }

    function fetchPlaylist(net, playlist, token, limit, done, fail) {
        var p = { part: 'snippet', playlistId: playlist, maxResults: limit };
        if (token) p.pageToken = token;
        net.silent(ytUrl('playlistItems', p), function (json) {
            var next = json.nextPageToken || '';
            var videos = parseVideos(json).filter(function (v) { return !/#shorts?\b/i.test(v.title); });
            if (!videos.length) return done([], next);
            removeShorts(net, videos, function (clean) { done(clean, next); });
        }, function () { fail('Не вдалося завантажити відео'); });
    }

    /* Прибрати Shorts: вертикальні відео, ролики до 60 с, позначка #shorts в описі */
    function isoSeconds(iso) {
        var m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || '');
        return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
    }

    function removeShorts(net, videos, done, onlyPlayable) {
        net.silent(ytUrl('videos', { part: 'contentDetails,player,snippet,status', id: videos.map(function (v) { return v.id; }).join(','), maxHeight: 360, maxResults: 50 }), function (json) {
            var info = {};
            (json.items || []).forEach(function (it) { info[it.id] = it; });
            done(videos.filter(function (v) {
                var it = info[v.id];
                if (!it) return false; // приватні / видалені
                var sec = isoSeconds(it.contentDetails && it.contentDetails.duration);
                var pl = it.player || {};
                var vertical = pl.embedWidth && pl.embedHeight && +pl.embedWidth < +pl.embedHeight;
                var tagged = /#shorts?\b/i.test((it.snippet && it.snippet.description) || '');
                if (vertical || tagged) return false;
                if (sec && sec <= 60) return false;
                if (onlyPlayable && it.status && it.status.embeddable === false) return false; // автор заборонив вбудовування
                if (sec) v.duration = sec;
                return true;
            }));
        }, function () { done(videos); });
    }

    function tmdbSearch(it, done) {
        var q = it.q, m = it.m, y = it.y;
        var key = 'tm_' + m + '_' + q + (y || '');
        var c = cacheGet(key, CACHE_META * 7);
        if (c) return done(c);
        new Lampa.Reguest().silent(tmdbUrl('search/' + m + '?query=' + encodeURIComponent(q) + (y ? (m === 'tv' ? '&first_air_date_year=' : '&year=') + y : '')), function (json) {
            var r = json.results && json.results[0];
            if (r) cacheSet(key, r);
            done(r || null);
        }, function () { done(null); });
    }

    /* Фото коміків: одним записом у кеш */
    function loadPeople(done) {
        var mem = cacheGet('people', CACHE_META * 7) || {};
        var need = COMICS.filter(function (c) { return c.tmdb && !(c.tmdb in mem); });
        var left = need.length;
        if (!left) return done(mem);
        var end = function () { if (--left === 0) { cacheSet('people', mem); done(mem); } };
        need.forEach(function (c) {
            new Lampa.Reguest().silent(tmdbUrl('person/' + c.tmdb), function (r) { mem[c.tmdb] = r.profile_path || ''; end(); }, end);
        });
    }

    /* Телешоу, які в TMDB не мають жанру (Ліга Сміху, Хто зверху?, Танці з зірками, Я люблю Україну…) */
    var TV_SHOWS = [329708, 54941, 238169, 238160, 342571, 342679, 342828, 345871];

    /* Фільми та серіали, де знімався комік (без документальних, новин і хроніки) */
    function loadCredits(comic, done) {
        var key = 'cr_' + comic.tmdb, c = cacheGet(key, CACHE_META * 7);
        if (c) return done(c);
        new Lampa.Reguest().silent(tmdbUrl('person/' + comic.tmdb + '/combined_credits'), function (json) {
            var seen = {}, out = { movie: [], tv: [], show: [] };
            (json.cast || []).forEach(function (r) {
                var g = r.genre_ids || [], id = r.media_type + r.id;
                if (seen[id] || g.indexOf(99) >= 0 || g.indexOf(10763) >= 0) return;
                var himself = /self|himself|herself|archive|сам[ау]? себе/i.test(r.character || '');
                if (r.media_type === 'movie' && himself) return;
                seen[id] = 1;
                var show = r.media_type === 'tv' && (himself || TV_SHOWS.indexOf(r.id) >= 0 || g.indexOf(10764) >= 0 || g.indexOf(10767) >= 0);
                var card = { v: r.vote_count || 0 };
                ['id', 'title', 'name', 'original_title', 'original_name', 'original_language', 'poster_path', 'backdrop_path', 'release_date', 'first_air_date', 'vote_average'].forEach(function (k) { if (r[k]) card[k] = r[k]; });
                out[r.media_type === 'movie' ? 'movie' : show ? 'show' : 'tv'].push(card);
            });
            for (var k in out) {
                out[k].sort(function (a, b) { return (b.poster_path ? 1 : 0) - (a.poster_path ? 1 : 0) || b.v - a.v; });
                out[k] = out[k].slice(0, 30);
            }
            cacheSet(key, out);
            done(out);
        }, function () { done({ movie: [], tv: [], show: [] }); });
    }

    /* ------------------------------ пошук по всьому YouTube ------------------------------
     * Один запит search.list коштує 100 одиниць квоти, тому пошук іде лише за командою
     * користувача, а результати зберігаються на добу (останні 12 запитів).
     */
    var KINDS = [
        { id: 'all', title: 'Усе', add: '', types: 'video,playlist,channel' },
        { id: 'series', title: 'Серіали', add: ' серіал всі серії', types: 'video,playlist', min: 600 },
        { id: 'movie', title: 'Фільми', add: ' фільм повністю', types: 'video', min: 2400 },
        { id: 'show', title: 'Шоу та випуски', add: ' шоу повний випуск', types: 'video,playlist', min: 600 }
    ];

    function searchStore() {
        var s = Lampa.Storage.get(PLUGIN + '_search', '[]');
        if (typeof s === 'string') { try { s = JSON.parse(s); } catch (e) { s = []; } }
        return Array.isArray(s) ? s : [];
    }

    function searchYoutube(net, query, kind, token, done, fail) {
        var key = kind.id + '|' + query.toLowerCase() + '|' + token;
        var hit = searchStore().filter(function (x) { return x.key === key && Date.now() - x.time < CACHE_META; })[0];
        if (hit) return done(hit.data);

        var p = { part: 'snippet', q: query + kind.add, type: kind.types, maxResults: 50, relevanceLanguage: 'uk', regionCode: 'UA' };
        if (kind.types === 'video') { p.videoDuration = 'long'; p.videoEmbeddable = 'true'; }
        if (token) p.pageToken = token;

        net.silent(ytUrl('search', p), function (json) {
            var out = { channels: [], playlists: [], videos: [], next: json.nextPageToken || '' };
            (json.items || []).forEach(function (r) {
                var s = r.snippet || {}, th = s.thumbnails || {}, id = r.id || {};
                var o = {
                    id: id.videoId || id.playlistId || id.channelId,
                    title: decode(s.title || ''),
                    channel: s.channelId || '',
                    channelTitle: decode(s.channelTitle || ''),
                    date: (s.publishedAt || '').slice(0, 10).split('-').reverse().join('.'),
                    img: (th.high || th.medium || th['default'] || {}).url || ''
                };
                if (!o.id) return;
                if (id.videoId) { if (!/#shorts?\b/i.test(o.title)) out.videos.push(o); }
                else if (id.playlistId) out.playlists.push(o);
                else out.channels.push(o);
            });
            var finish = function (videos) {
                out.videos = videos.filter(function (v) { return !kind.min || !v.duration || v.duration >= kind.min; });
                var store = searchStore().filter(function (x) { return x.key !== key; });
                store.unshift({ key: key, time: Date.now(), data: out });
                Lampa.Storage.set(PLUGIN + '_search', store.slice(0, 12));
                done(out);
            };
            if (out.videos.length) removeShorts(net, out.videos, finish, Lampa.Storage.get(PLUGIN + '_player', 'lampa') !== 'android');
            else finish([]);
        }, function (xhr) {
            var code = xhr && xhr.status;
            fail(code === 403 || code === 429
                ? 'Денний ліміт пошуку YouTube вичерпано. Спробуйте завтра або вкажіть власний ключ у налаштуваннях плагіна.'
                : 'Не вдалося виконати пошук. Перевірте з\'єднання.');
        });
    }

    function openSearch(query, kind) {
        Lampa.Activity.push({ url: '', title: 'YouTube: ' + query, component: PLUGIN + '_search', query: query, kind: kind || 'all', page: 1 });
    }

    function askSearch() {
        var from = Lampa.Controller.enabled().name;
        Lampa.Input.edit({ title: 'Пошук на YouTube', value: '', free: true, nosave: true, nomic: true, confirmOnly: true, onCancel: function () { Lampa.Controller.toggle(from); } }, function (text) {
            Lampa.Controller.toggle(from);
            text = (text || '').trim();
            if (text) openSearch(text);
        });
    }

    function clock(sec) {
        var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
        return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }

    function companyIds(name, done) {
        var c = cacheGet('co_' + name);
        if (c !== null && c !== undefined) return done(c);
        new Lampa.Reguest().silent(tmdbUrl('search/company?query=' + encodeURIComponent(name)), function (json) {
            var ids = (json.results || []).slice(0, 3).map(function (x) { return x.id; }).join('|');
            cacheSet('co_' + name, ids);
            done(ids);
        }, function () { done(''); });
    }

    function companyDiscoverUrl(ids, t) {
        var u = 'discover/' + t.method + '?with_companies=' + ids + '&sort_by=popularity.desc';
        if (t.genre) u += '&with_genres=' + t.genre;
        if (t.nogenre) u += '&without_genres=' + t.nogenre;
        return u;
    }

    /* ------------------------------ картки ------------------------------ */

    function tileEl(studio, col, onEnter) {
        var count = col.items.length;
        var label = col.kind === 'show' ? plural(count, 'шоу', 'шоу', 'шоу')
            : col.kind === 'series' ? plural(count, 'серіал', 'серіали', 'серіалів')
            : col.kind === 'cartoon' ? plural(count, 'мультфільм', 'мультфільми', 'мультфільмів')
            : (count ? plural(count, 'фільм', 'фільми', 'фільмів') : 'Каталог фільмів');
        var angle = { show: 135, series: 160, cartoon: 110, movie: 200 }[col.kind] || 135;
        var el = $('<div class="ss-tile selector">' +
            '<div class="ss-tile__ico">' + (ICONS[col.kind] || ICONS.show) + '</div>' +
            '<div class="ss-tile__body"><div class="ss-tile__title">' + esc(col.title) + '</div>' +
            '<div class="ss-tile__count">' + esc(label) + '</div></div></div>');
        var shade = { show: 0, series: 0.18, cartoon: 0.32, movie: 0.46 }[col.kind] || 0;
        el.css('background', 'linear-gradient(rgba(0,0,0,' + shade + '),rgba(0,0,0,' + shade + ')),' + gradient(studio.colors, angle));
        var src = logo(studioChannel(studio));
        if (src) {
            var img = $('<img class="ss-tile__logo">');
            img.on('error', function () { img.remove(); });
            img.attr('src', src);
            el.append(img);
        }
        el.on('hover:enter', onEnter);
        return el;
    }

    function wideCard(opt) {
        var el = $('<div class="ss-card selector"><div class="ss-card__img"></div>' +
            '<div class="ss-card__foot"><div class="ss-card__text"><div class="ss-card__title"></div><div class="ss-card__meta"></div></div></div></div>');
        el.find('.ss-card__title').text(opt.title);
        el.find('.ss-card__meta').text(opt.meta || '');
        var box = el.find('.ss-card__img');
        if (opt.colors) box.css('background', gradient(opt.colors, 135));
        if (opt.img) {
            var img = $('<img>');
            img.on('error', function () { img.remove(); box.append('<div class="ss-card__noimg">' + esc(opt.title) + '</div>'); });
            img.attr('src', opt.img);
            box.append(img);
        } else {
            box.append('<div class="ss-card__noimg">' + esc(opt.title) + '</div>');
        }
        if (opt.logo) {
            var lg = $('<img class="ss-card__logo">');
            lg.on('error', function () { lg.remove(); });
            lg.attr('src', opt.logo);
            el.find('.ss-card__foot').prepend(lg);
        }
        if (opt.badge) box.append('<div class="ss-card__badge">' + esc(opt.badge) + '</div>');
        if (opt.onEnter) el.on('hover:enter', opt.onEnter);
        return el;
    }

    function posterCard(card, method, fallbackTitle) {
        var title = card ? (card.title || card.name) : fallbackTitle;
        var year = card ? ((card.release_date || card.first_air_date || '') + '').slice(0, 4) : '';
        var el = wideCard({
            title: title,
            meta: year + (card && card.vote_average ? '  ★ ' + parseFloat(card.vote_average).toFixed(1) : ''),
            img: card ? tmdbImg(card.poster_path) : '',
            onEnter: function () {
                if (card) openCard(card, method);
            }
        });
        el.addClass('ss-card--poster');
        return el;
    }

    function openCard(card, method) {
        Lampa.Activity.push({ url: '', component: 'full', id: card.id, method: method, card: card, source: 'tmdb', studio_shows: true });
    }

    function photoEl(comic, people, cls) {
        var initials = comic.name.split(' ').map(function (w) { return w.charAt(0); }).join('');
        var el = $('<div class="' + cls + '"><span>' + esc(initials) + '</span></div>');
        var src = tmdbImg(people[comic.tmdb]) || logo(comic.channel);
        if (src) {
            var img = $('<img>');
            img.on('error', function () { img.remove(); });
            img.attr('src', src);
            el.append(img);
        }
        return el;
    }

    function comicCard(comic, people) {
        var el = $('<div class="ss-comic selector"><div class="ss-comic__name">' + esc(comic.name) + '</div><div class="ss-comic__role">' + esc(comic.role) + '</div></div>');
        el.prepend(photoEl(comic, people, 'ss-comic__photo'));
        el.on('hover:enter', function () {
            Lampa.Activity.push({ url: '', title: comic.name, component: PLUGIN + '_comic', comic: comic.name, page: 1 });
        });
        return el;
    }

    function textChip(title, icon, onEnter) {
        return $('<div class="ss-chip ss-chip--text selector">' + (icon || '') + '<span>' + esc(title) + '</span></div>').on('hover:enter', onEnter);
    }

    /* Картка серіалу / шоу (плейлист або сезони) */
    function seriesCard(it, studio, meta) {
        studio = studio || YT_STUDIO;
        var ids = itemPlaylists(it);
        var first = meta[ids[0]] || {};
        var total = 0;
        ids.forEach(function (id) { total += (meta[id] && meta[id].count) || 0; });
        var badge = it.s ? plural(it.s.length, 'сезон', 'сезони', 'сезонів') : (total ? plural(total, 'відео', 'відео', 'відео') : '');
        return wideCard({
            title: it.t,
            meta: (it.s && total ? plural(total, 'серія', 'серії', 'серій') + ' · ' : '') + (first.channelTitle || studio.name),
            img: first.img,
            logo: logo(first.channel),
            badge: badge,
            colors: studio.colors,
            onEnter: function () { openItem(it, studio); }
        }).on('hover:long', function () { if (it.tv) openYoutube(it, studio); });
    }

    function openItem(it, studio) {
        if (it.q) {
            tmdbSearch(it, function (card) {
                if (card) openCard(card, it.m);
                else Lampa.Noty.show('Не знайдено в каталозі');
            });
            return;
        }
        // Серіал є в Lampa — показуємо його картку (на ній буде кнопка YouTube)
        if (it.tv) {
            return openCard({ id: it.tv, name: it.t, original_name: it.t }, 'tv'); // решту Lampa завантажує сама
        }
        openYoutube(it, studio);
    }

    /* Серії на YouTube: вибір сезону або одразу список */
    function openYoutube(it, studio) {
        if (it.s) {
            var ctrl = Lampa.Controller.enabled().name;
            Lampa.Select.show({
                title: it.t,
                items: it.s.map(function (x) { return { title: x[0], pl: x[1] }; }),
                onSelect: function (a) {
                    Lampa.Activity.push({ url: '', title: it.t + ' — ' + a.title, component: PLUGIN + '_videos', playlist: a.pl, studio: studio.id, page: 1 });
                },
                onBack: function () { Lampa.Controller.toggle(ctrl); }
            });
            return;
        }
        Lampa.Activity.push({ url: '', title: it.t, component: PLUGIN + '_videos', playlist: it.p, studio: studio.id, page: 1 });
    }

    /* Умовна «студія» для відео поза каталогом */
    var YT_STUDIO = { id: '', name: 'YouTube', short: 'YT', tagline: '', colors: ['#ff3b30', '#8b0000'], collections: [] };

    /* Кнопка YouTube на картці Lampa: серіали з каталогу — одразу до серій,
     * інші картки, відкриті з плагіна, — пошук по YouTube */
    function addCardButton(e) {
        if (e.type !== 'complite' || !e.data || !e.data.movie || !e.object) return;
        var movie = e.data.movie, isTv = e.object.method === 'tv' || !!movie.first_air_date, found = [];
        if (isTv) STUDIOS.forEach(function (st) {
            st.collections.forEach(function (c) { c.items.forEach(function (it) { if (it.tv === movie.id) found.push({ title: it.t + ' · ' + st.name, it: it, st: st }); }); });
        });
        if (!found.length && !e.object.studio_shows) return;

        var body = e.body || e.object.activity.render();
        var box = body.find('.full-start-new__buttons, .full-start__buttons').eq(0);
        if (!box.length || box.find('.view--' + PLUGIN).length) return;

        var btn = $('<div class="full-start__button selector view--' + PLUGIN + '">' + ICONS.youtube + '<span>YouTube</span></div>');
        btn.on('hover:enter', function () {
            if (!found.length) return openSearch(movie.title || movie.name, isTv ? 'series' : 'movie');
            if (found.length === 1) return openYoutube(found[0].it, found[0].st);
            var ctrl = Lampa.Controller.enabled().name;
            Lampa.Select.show({
                title: 'YouTube', items: found,
                onSelect: function (a) { Lampa.Controller.toggle(ctrl); openYoutube(a.it, a.st); },
                onBack: function () { Lampa.Controller.toggle(ctrl); }
            });
        });
        box.prepend(btn);
    }

    function findStudio(id) {
        if (id === '') return YT_STUDIO;
        for (var i = 0; i < STUDIOS.length; i++) if (STUDIOS[i].id === id) return STUDIOS[i];
        return STUDIOS[0];
    }

    /* ------------------------- базовий компонент ------------------------- */

    function bindController(ctx, scroll) {
        Lampa.Controller.add('content', {
            toggle: function () {
                Lampa.Controller.collectionSet(scroll.render());
                Lampa.Controller.collectionFocus(ctx.last || false, scroll.render());
            },
            left: function () {
                if (Navigator.canmove('left')) Navigator.move('left');
                else Lampa.Controller.toggle('menu');
            },
            right: function () { Navigator.move('right'); },
            up: function () {
                if (Navigator.canmove('up')) Navigator.move('up');
                else Lampa.Controller.toggle('head');
            },
            down: function () { Navigator.move('down'); },
            back: function () { Lampa.Activity.backward(); }
        });
        Lampa.Controller.toggle('content');
    }

    function refreshController(ctx, scroll) {
        var a = Lampa.Activity.active();
        if (a && a.activity === ctx.activity && Lampa.Controller.enabled().name === 'content') {
            Lampa.Controller.collectionSet(scroll.render());
            Lampa.Controller.collectionFocus(ctx.last || false, scroll.render()); // collectionSet скидає фокус
        }
    }

    /* Горизонтальний ряд карток */
    function makeLine(self, scroll, rowScrolls, title, parent) {
        var line = $('<div class="ss-line">' + (title ? '<div class="ss-line__title">' + esc(title) + '</div>' : '') + '</div>');
        var rs = new Lampa.Scroll({ horizontal: true, step: 300 });
        rowScrolls.push(rs);
        line.append(rs.render());
        parent.append(line);
        var bind = function (card) {
            card.on('hover:focus', function () {
                self.last = card[0];
                rs.update(card, true);
                scroll.update(line, true);
            });
            return card;
        };
        return {
            el: line,
            add: function (card) { rs.append(bind(card)); },
            replace: function (old, card) { old.replaceWith(bind(card)); }
        };
    }

    /* ======================= ГОЛОВНА СТОРІНКА ======================= */

    function MainPage() {
        var self = this;
        var scroll = new Lampa.Scroll({ mask: true, over: true, step: 300 });
        var html = $('<div></div>');
        var page = $('<div class="ss-page"></div>');
        var rowScrolls = [];
        this.last = null;

        this.create = function () {
            this.activity.loader(true);
            scroll.minus();
            html.append(scroll.render());
            scroll.append(page);

            page.append('<div class="ss-hero"><div class="ss-hero__title">Студії гумору</div>' +
                '<div class="ss-hero__sub">Коміки, шоу, серіали, мультфільми та фільми України в одному місці</div>' +
                '<div class="ss-hero__chips"></div></div>');

            var allIds = [];
            STUDIOS.forEach(function (st) {
                st.collections.forEach(function (c) {
                    c.items.forEach(function (it) { allIds = allIds.concat(itemPlaylists(it)); });
                });
            });

            loadAll(allIds, function (meta) {
                loadLogos(comicChannels(), function () { loadPeople(function (people) {
                    self.buildHero();
                    var comics = self.line('Найпопулярніші коміки України', page);
                    COMICS.forEach(function (c) { comics.add(comicCard(c, people)); });
                    var top = self.line('Топ шоу', page);
                    TOP_SHOWS.forEach(function (ref) {
                        var r = resolveItem(ref);
                        if (r) top.add(seriesCard(r.it, r.st, meta));
                    });
                    STUDIOS.forEach(function (st) { self.buildStudio(st, meta); });
                    self.activity.loader(false);
                    self.activity.toggle();
                }); });
            });

            return this.render();
        };

        /* Логотипи студій у шапці: OK переносить до блоку студії */
        this.buildHero = function () {
            var chips = page.find('.ss-hero__chips');
            [textChip('Коміки України', ICONS.show.replace('#fff', 'currentColor'), function () {
                Lampa.Activity.push({ url: '', title: 'Коміки України', component: PLUGIN + '_comics', page: 1 });
            }), textChip('Пошук на YouTube', ICONS.search, askSearch)].forEach(function (chip) {
                chip.on('hover:focus', function () { self.last = chip[0]; scroll.update(page.find('.ss-hero'), true); });
                chips.append(chip);
            });
            STUDIOS.forEach(function (st) {
                var chip = $('<div class="ss-chip selector"></div>').append(badgeEl(st, 'ss-chip__logo')).append($('<span></span>').text(st.name));
                chip.on('hover:focus', function () {
                    self.last = chip[0];
                    scroll.update(page.find('.ss-hero'), true);
                }).on('hover:enter', function () {
                    var target = page.find('.ss-studio[data-id="' + st.id + '"] .selector')[0];
                    if (target) Lampa.Controller.collectionFocus(target, scroll.render());
                });
                chips.append(chip);
            });
        };

        this.line = function (title, parent) { return makeLine(self, scroll, rowScrolls, title, parent); };

        this.buildStudio = function (st, meta) {
            var block = $('<div class="ss-studio" data-id="' + st.id + '"><div class="ss-studio__head">' +
                '<div><div class="ss-studio__name">' + esc(st.name) + '</div><div class="ss-studio__tag">' + esc(st.tagline) + '</div></div>' +
                '</div></div>');
            block.find('.ss-studio__head').prepend(badgeEl(st, 'ss-studio__badge'));
            page.append(block);

            // 1) плитки підбірок
            if (st.collections.length > 1 || st.collections[0].tmdb) {
                var tiles = this.line('', block);
                st.collections.forEach(function (col, i) {
                    tiles.add(tileEl(st, col, function () {
                        Lampa.Activity.push({ url: '', title: st.name + ' — ' + col.title, component: PLUGIN + '_collection', studio: st.id, col: i, page: 1 });
                    }));
                });
            }

            // 2) ряди підбірок з картками (серіали, шоу, мультфільми)
            st.collections.forEach(function (col) {
                if (!col.items.length) return;
                var row = self.line(col.title, block);
                col.items.forEach(function (it) {
                    if (it.q) {
                        var ph = posterCard(null, it.m, it.t);
                        row.add(ph);
                        tmdbSearch(it, function (card) {
                            if (!card) return;
                            row.replace(ph, posterCard(card, it.m));
                            refreshController(self, scroll);
                        });
                    } else {
                        row.add(seriesCard(it, st, meta));
                    }
                });
            });

            // 3) новинки студії
            if (st.news) {
                var news = this.line('Нові відео', block);
                news.el.hide();
                var render = function (videos) {
                    if (!videos.length) return news.el.remove();
                    videos.forEach(function (v, i) {
                        news.add(wideCard({ title: v.title, meta: v.date, img: v.img, logo: logo(studioChannel(st)), colors: st.colors, onEnter: function () { playVideo(videos, i); } }));
                    });
                    news.el.show();
                    refreshController(self, scroll);
                };
                var c = cacheGet('new2_' + st.id, CACHE_NEW);
                if (c) render(c);
                else fetchPlaylist(new Lampa.Reguest(), st.news, '', 50, function (v) { v = v.slice(0, 15); cacheSet('new2_' + st.id, v); render(v); }, function () { news.el.remove(); });
            }
        };

        this.start = function () { bindController(self, scroll); };
        this.pause = function () {};
        this.stop = function () {};
        this.render = function () { return html; };
        this.destroy = function () {
            rowScrolls.forEach(function (r) { r.destroy(); });
            scroll.destroy();
            html.remove();
        };
    }

    /* ==================== ПІДБІРКА (усі серіали / шоу / фільми) ==================== */

    function CollectionPage(object) {
        var self = this;
        var st = findStudio(object.studio);
        var col = st.collections[object.col] || st.collections[0];
        var scroll = new Lampa.Scroll({ mask: true, over: true, step: 300 });
        var html = $('<div></div>');
        var grid = $('<div class="ss-grid"></div>');
        var shown = {}; // щоб фільм не показувався двічі
        this.last = null;

        function add(card) {
            card.on('hover:focus', function () { self.last = card[0]; scroll.update(card, true); });
            grid.append(card);
        }

        this.create = function () {
            this.activity.loader(true);
            scroll.minus();
            html.append(scroll.render());
            scroll.append(grid);

            var head = $('<div class="ss-grid__head"><div><div class="ss-grid__title"></div><div class="ss-grid__sub"></div></div></div>');
            head.find('.ss-grid__title').text(col.title + ' · ' + st.name);
            head.find('.ss-grid__sub').text(st.tagline);
            grid.append(head);

            var ids = [];
            col.items.forEach(function (it) { ids = ids.concat(itemPlaylists(it)); });

            loadAll(ids, function (meta) {
                head.prepend(badgeEl(st, 'ss-studio__badge'));
                col.items.forEach(function (it) {
                    if (it.q) {
                        var ph = posterCard(null, it.m, it.t);
                        add(ph);
                        tmdbSearch(it, function (card) {
                            if (!card) return;
                            if (shown[card.id]) shown[card.id].remove();
                            var real = posterCard(card, it.m);
                            shown[card.id] = real;
                            real.on('hover:focus', function () { self.last = real[0]; scroll.update(real, true); });
                            ph.replaceWith(real);
                            refreshController(self, scroll);
                        });
                    } else {
                        add(seriesCard(it, st, meta));
                    }
                });

                if (col.tmdb) self.loadTmdb(col.tmdb);

                self.activity.loader(false);
                self.activity.toggle();
            });

            return this.render();
        };

        this.loadTmdb = function (t) {
            companyIds(t.company, function (ids) {
                if (!ids) return;
                new Lampa.Reguest().silent(tmdbUrl(companyDiscoverUrl(ids, t)), function (json) {
                    var list = json.results || [];
                    if (!list.length) return;
                    grid.append('<div class="ss-grid__section">З каталогу</div>');
                    list.forEach(function (card) {
                        if (shown[card.id]) return;
                        add(shown[card.id] = posterCard(card, t.method));
                    });
                    refreshController(self, scroll);
                });
            });
        };

        this.start = function () { bindController(self, scroll); };
        this.pause = function () {};
        this.stop = function () {};
        this.render = function () { return html; };
        this.destroy = function () { scroll.destroy(); html.remove(); };
    }

    /* ==================== УСІ ВИПУСКИ / СЕРІЇ ==================== */

    function VideoList(object) {
        var self = this;
        var st = findStudio(object.studio);
        var net = new Lampa.Reguest();
        var scroll = new Lampa.Scroll({ mask: true, over: true, step: 300, end_ratio: 2 });
        var html = $('<div></div>');
        var grid = $('<div class="ss-grid"></div>');
        var token = '', loading = false, finished = false, number = 0, all = [];
        this.last = null;

        this.create = function () {
            this.activity.loader(true);
            scroll.minus();
            html.append(scroll.render());
            scroll.append(grid);
            var head = $('<div class="ss-grid__head"><div><div class="ss-grid__title">' + esc(object.title || '') + '</div>' +
                '<div class="ss-grid__sub">' + esc(object.channel_title || st.name) + '</div></div></div>');
            grid.append(head);
            var ch = object.channel;
            loadLogos(ch ? { x: { channel: ch } } : {}, function () {
                head.prepend(badgeEl(ch ? { name: object.channel_title, colors: st.colors, news: 'UU' + ch.slice(2) } : st, 'ss-studio__badge'));
            });
            scroll.onEnd = function () { self.next(); };
            this.next(true);
            return this.render();
        };

        this.next = function (first) {
            if (loading || finished) return;
            loading = true;
            fetchPlaylist(net, object.playlist, token, 50, function (videos, next) {
                loading = false;
                token = next;
                if (!next) finished = true;
                if (first && !videos.length) return self.empty('Немає відео');
                videos.forEach(function (v) {
                    number++;
                    var pos = all.length;
                    all.push(v);
                    var card = wideCard({ title: v.title, meta: v.date, img: v.img, badge: '#' + number, colors: st.colors, onEnter: function () { playVideo(all, pos); } });
                    card.on('hover:focus', function () { self.last = card[0]; scroll.update(card, true); });
                    grid.append(card);
                });
                if (first) {
                    self.activity.loader(false);
                    self.activity.toggle();
                } else refreshController(self, scroll);
            }, function (err) {
                loading = false;
                if (first) self.empty(err);
            });
        };

        this.empty = function (text) {
            var empty = new Lampa.Empty({ descr: text });
            html.empty().append(empty.render());
            this.start = empty.start;
            this.activity.loader(false);
            this.activity.toggle();
        };

        this.start = function () { bindController(self, scroll); };
        this.pause = function () {};
        this.stop = function () {};
        this.render = function () { return html; };
        this.destroy = function () { net.clear(); scroll.destroy(); html.remove(); };
    }

    /* ==================== УСІ КОМІКИ ==================== */

    function ComicsPage() {
        var self = this;
        var scroll = new Lampa.Scroll({ mask: true, over: true, step: 300 });
        var html = $('<div></div>');
        var grid = $('<div class="ss-grid"><div class="ss-grid__head"><div><div class="ss-grid__title">Найпопулярніші коміки України</div>' +
            '<div class="ss-grid__sub">Їхні шоу, фільми та серіали</div></div></div></div>');
        this.last = null;

        this.create = function () {
            this.activity.loader(true);
            scroll.minus();
            html.append(scroll.render());
            scroll.append(grid);
            loadLogos(comicChannels(), function () {
                loadPeople(function (people) {
                    COMICS.forEach(function (c) {
                        var card = comicCard(c, people);
                        card.on('hover:focus', function () { self.last = card[0]; scroll.update(card, true); });
                        grid.append(card);
                    });
                    self.activity.loader(false);
                    self.activity.toggle();
                });
            });
            return this.render();
        };

        this.start = function () { bindController(self, scroll); };
        this.pause = function () {};
        this.stop = function () {};
        this.render = function () { return html; };
        this.destroy = function () { scroll.destroy(); html.remove(); };
    }

    /* ==================== СТОРІНКА КОМІКА ==================== */

    function ComicPage(object) {
        var self = this;
        var comic = COMICS.filter(function (c) { return c.name === object.comic; })[0] || COMICS[0];
        var scroll = new Lampa.Scroll({ mask: true, over: true, step: 300 });
        var html = $('<div></div>');
        var page = $('<div class="ss-page"></div>');
        var rowScrolls = [];
        this.last = null;

        this.create = function () {
            this.activity.loader(true);
            scroll.minus();
            html.append(scroll.render());
            scroll.append(page);

            var shows = comic.shows.map(resolveItem).filter(function (r) { return r; });
            var ids = [];
            shows.forEach(function (r) { ids = ids.concat(itemPlaylists(r.it)); });

            loadAll(ids, function (meta) {
                loadPeople(function (people) {
                    loadCredits(comic, function (credits) {
                        var head = $('<div class="ss-person"><div><div class="ss-person__name">' + esc(comic.name) + '</div>' +
                            '<div class="ss-person__role">' + esc(comic.role) + '</div><div class="ss-person__chips"></div></div></div>');
                        head.prepend(photoEl(comic, people, 'ss-person__photo'));
                        page.append(head);

                        var chips = [textChip('Знайти всі відео на YouTube', ICONS.search, function () { openSearch(comic.name); })];
                        if (comic.channel) chips.unshift(textChip('Власний канал', ICONS.youtube, function () { openChannel(comic.channel, comic.name); }));
                        chips.forEach(function (chip) {
                            chip.on('hover:focus', function () { self.last = chip[0]; scroll.update(head, true); });
                            head.find('.ss-person__chips').append(chip);
                        });

                        if (shows.length) {
                            var row = makeLine(self, scroll, rowScrolls, 'Шоу та серіали на YouTube', page);
                            shows.forEach(function (r) { row.add(seriesCard(r.it, r.st, meta)); });
                        }
                        [['movie', 'Фільми', 'movie'], ['tv', 'Серіали', 'tv'], ['show', 'Участь у телешоу', 'tv']].forEach(function (g) {
                            if (!credits[g[0]].length) return;
                            var line = makeLine(self, scroll, rowScrolls, g[1], page);
                            credits[g[0]].forEach(function (card) { line.add(posterCard(card, g[2])); });
                        });
                        self.activity.loader(false);
                        self.activity.toggle();
                    });
                });
            });
            return this.render();
        };

        this.start = function () { bindController(self, scroll); };
        this.pause = function () {};
        this.stop = function () {};
        this.render = function () { return html; };
        this.destroy = function () {
            rowScrolls.forEach(function (r) { r.destroy(); });
            scroll.destroy();
            html.remove();
        };
    }

    function comicChannels() {
        var m = {};
        COMICS.forEach(function (c) { if (c.channel) m[c.channel] = { channel: c.channel }; });
        return m;
    }

    function openChannel(channel, title) {
        Lampa.Activity.push({ url: '', title: title, component: PLUGIN + '_videos', playlist: 'UU' + channel.slice(2), studio: '', channel: channel, channel_title: title, page: 1 });
    }

    /* ==================== ПОШУК ПО YOUTUBE ==================== */

    function SearchPage(object) {
        var self = this;
        var kind = KINDS.filter(function (k) { return k.id === object.kind; })[0] || KINDS[0];
        var net = new Lampa.Reguest();
        var scroll = new Lampa.Scroll({ mask: true, over: true, step: 300 });
        var html = $('<div></div>');
        var page = $('<div class="ss-page"></div>');
        var rowScrolls = [], all = [], grid = null, more = null, loading = false;
        this.last = null;

        this.create = function () {
            this.activity.loader(true);
            scroll.minus();
            html.append(scroll.render());
            scroll.append(page);

            var head = $('<div class="ss-person"><div><div class="ss-person__name">' + esc(object.query) + '</div>' +
                '<div class="ss-person__role">Результати з усього YouTube</div><div class="ss-person__chips"></div></div></div>');
            KINDS.forEach(function (k) {
                var chip = textChip(k.title, '', function () {
                    if (k.id !== kind.id) Lampa.Activity.replace({ kind: k.id });
                });
                if (k.id === kind.id) chip.addClass('ss-chip--on');
                focus(chip, head);
                head.find('.ss-person__chips').append(chip);
            });
            var again = textChip('Новий пошук', ICONS.search, askSearch);
            focus(again, head);
            head.find('.ss-person__chips').append(again);
            page.append(head);

            self.catalog(function () {
                self.load('', function () {
                    self.activity.loader(false);
                    self.activity.toggle();
                });
            });
            return this.render();
        };

        function focus(el, target) {
            el.on('hover:focus', function () { self.last = el[0]; scroll.update(target || el, true); });
            return el;
        }

        /* Те саме з каталогу Lampa: фільм або серіал відкриється карткою */
        this.catalog = function (done) {
            net.silent(tmdbUrl('search/multi?query=' + encodeURIComponent(object.query)), function (json) {
                var list = (json.results || []).filter(function (r) {
                    return r.poster_path && (r.media_type === 'movie' && kind.id !== 'series' || r.media_type === 'tv' && kind.id !== 'movie');
                }).slice(0, 12);
                if (list.length) {
                    var line = makeLine(self, scroll, rowScrolls, 'Є в Lampa', page);
                    list.forEach(function (r) { line.add(posterCard(r, r.media_type)); });
                }
                done();
            }, function () { done(); });
        };

        this.load = function (token, done) {
            if (loading) return;
            loading = true;
            searchYoutube(net, object.query, kind, token, function (res) {
                var meta = {};
                res.channels.concat(res.playlists, res.videos).forEach(function (v) { if (v.channel) meta[v.channel] = { channel: v.channel }; });
                loadLogos(meta, function () {
                    loading = false;
                    self.show(res);
                    done();
                });
            }, function (err) {
                loading = false;
                if (more) { more.find('span').text('Показати ще'); Lampa.Noty.show(err); }
                else page.append($('<div class="ss-note"></div>').text(err));
                done();
            });
        };

        this.show = function (res) {
            if (more) { more.remove(); more = null; }
            var firstNew = null;

            if (!grid) {
                if (res.channels.length) {
                    var ch = makeLine(self, scroll, rowScrolls, 'Канали', page);
                    res.channels.forEach(function (c) {
                        ch.add(wideCard({ title: c.title, meta: 'Канал YouTube', img: c.img, colors: YT_STUDIO.colors, onEnter: function () { openChannel(c.id, c.title); } }));
                    });
                }
                if (res.playlists.length) {
                    var pl = makeLine(self, scroll, rowScrolls, 'Серіали та добірки', page);
                    res.playlists.forEach(function (p) {
                        pl.add(wideCard({
                            title: p.title, meta: p.channelTitle, img: p.img, logo: logo(p.channel), badge: 'плейлист', colors: YT_STUDIO.colors,
                            onEnter: function () {
                                Lampa.Activity.push({ url: '', title: p.title, component: PLUGIN + '_videos', playlist: p.id, studio: '', channel: p.channel, channel_title: p.channelTitle, page: 1 });
                            }
                        }));
                    });
                }
                if (res.videos.length) page.append('<div class="ss-line__title">Відео</div>');
                grid = $('<div class="ss-grid"></div>');
                page.append(grid);
                if (!res.videos.length && !res.playlists.length && !res.channels.length) page.append('<div class="ss-note">На YouTube нічого не знайдено</div>');
            }

            res.videos.forEach(function (v) {
                var pos = all.length;
                all.push(v);
                var card = focus(wideCard({
                    title: v.title, meta: v.channelTitle + ' · ' + v.date, img: v.img, logo: logo(v.channel),
                    badge: v.duration ? clock(v.duration) : '', colors: YT_STUDIO.colors,
                    onEnter: function () { playVideo(all, pos); }
                }));
                if (!firstNew) firstNew = card[0];
                grid.append(card);
            });

            if (res.next) {
                more = focus(textChip('Показати ще', ICONS.search, function () {
                    if (loading) return;
                    more.find('span').text('Завантаження…');
                    self.last = null;
                    self.load(res.next, function () { refreshController(self, scroll); });
                }));
                page.append($('<div style="padding:0 1.5em"></div>').append(more));
            }
            if (firstNew && all.length > res.videos.length) self.last = firstNew;
        };

        this.start = function () { bindController(self, scroll); };
        this.pause = function () {};
        this.stop = function () {};
        this.render = function () { return html; };
        this.destroy = function () {
            net.clear();
            rowScrolls.forEach(function (r) { r.destroy(); });
            scroll.destroy();
            html.remove();
        };
    }

    /* ------------------------------ ініціалізація ------------------------------ */

    var MENU_ICON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-3.5 6a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm7 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM12 18c-2.6 0-4.8-1.6-5.6-4h11.2c-.8 2.4-3 4-5.6 4Z"/></svg>';

    function addMenu() {
        var button = $('<li class="menu__item selector" data-action="' + PLUGIN + '">' +
            '<div class="menu__ico">' + MENU_ICON + '</div><div class="menu__text">Студії гумору</div></li>');
        button.on('hover:enter', function () {
            Lampa.Activity.push({ url: '', title: 'Студії гумору', component: PLUGIN + '_main', page: 1 });
        });
        $('.menu .menu__list').eq(0).append(button);
    }

    function addSettings() {
        if (!Lampa.SettingsApi) return;
        Lampa.SettingsApi.addComponent({ component: PLUGIN, name: 'Студії гумору', icon: MENU_ICON });
        Lampa.SettingsApi.addParam({
            component: PLUGIN,
            param: { name: PLUGIN + '_yt_key', type: 'input', values: '', 'default': '', placeholder: 'вбудований ключ' },
            field: { name: 'Власний YouTube API ключ', description: 'Необов\'язково. Якщо порожньо — використовується вбудований ключ.' }
        });
        Lampa.SettingsApi.addParam({
            component: PLUGIN,
            param: { name: PLUGIN + '_player', type: 'select', values: { lampa: 'Плеєр Lampa', android: 'Android (застосунок YouTube)' }, 'default': 'lampa' },
            field: { name: 'Плеєр', description: 'Чим відкривати випуски та серії. Варіант Android працює лише в застосунку Lampa для Android.' }
        });
        Lampa.SettingsApi.addParam({
            component: PLUGIN,
            param: { name: PLUGIN + '_clear', type: 'trigger', 'default': false },
            field: { name: 'Оновити дані', description: 'Очистити кеш обкладинок, новинок і пошуку' },
            onChange: function () {
                metaMem = null;
                logoMem = null;
                Lampa.Storage.set(PLUGIN + '_cache', {});
                Lampa.Storage.set(PLUGIN + '_search', []);
                Lampa.Noty.show('Кеш очищено');
            }
        });
    }

    function start() {
        $('head').append('<style id="' + PLUGIN + '-css">' + CSS + '</style>');
        Lampa.Component.add(PLUGIN + '_main', MainPage);
        Lampa.Component.add(PLUGIN + '_collection', CollectionPage);
        Lampa.Component.add(PLUGIN + '_videos', VideoList);
        Lampa.Component.add(PLUGIN + '_comics', ComicsPage);
        Lampa.Component.add(PLUGIN + '_comic', ComicPage);
        Lampa.Component.add(PLUGIN + '_search', SearchPage);
        Lampa.Listener.follow('full', addCardButton);
        addSettings();
        addMenu();
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();
