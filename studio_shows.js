/*!
 * «Студії гумору» — плагін для Lampa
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
     * genre (у підбірки) або g (у серіалу): comedy | drama | detective | world — розділ на вкладці «Серіали»
     * tv: id — серіал є в каталозі TMDB: плитка відкриває картку Lampa з кнопкою YouTube
     * tmdb: { company, method, genre?, nogenre? }  — додати до підбірки все від студії з TMDB
     * ================================================================== */
    var STUDIOS = [
        {
            id: 'kvartal',
            name: 'Квартал 95',
            short: '95',
            tagline: 'Вечірній Квартал, Свати, Слуга народу, Казкова Русь',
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
                        { t: 'Скарби', g: 'drama', tv: 316186, p: 'PLxXOH1KX3L9xOa2Jl8k3lPm6yl2EzBSQd' },
                        { t: 'Зворотний напрямок', g: 'drama', tv: 301860, p: 'PLxXOH1KX3L9wYNcUC7-mCirbx-inm6vgi' }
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
                        { t: 'Київ вдень та вночі', g: 'drama', tv: 197108, p: 'PLdEJCePEX576uSPwiV3cRZWJCOgnBtsoc' },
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
                    title: 'Драми та детективи', kind: 'series', genre: 'drama', items: [
                        { t: 'Школа', s: [['1 сезон', 'PLnTiu_mbcH73gcDfwca4icFQ2DQlZA4EU'], ['Недитячі ігри', 'PLnTiu_mbcH70Ezd0a3RBSeEKR3URquf-s'], ['Випускний', 'PLnTiu_mbcH70moqknYJnSG7oDxXZ55DST']] },
                        { t: 'Жіночий лікар. Нове життя', tv: 261125, s: [['1 сезон', 'PLnTiu_mbcH71wbC078uMUi-ea2kwTt3mG'], ['2 сезон', 'PLnTiu_mbcH73XDQtBE8NY1eh52KPX-jFa']] },
                        { t: 'Центральна лікарня', tv: 241668, p: 'PLnTiu_mbcH70JT9pKbMKvUzA5E-qrShBI' },
                        { t: 'Різниця у віці', tv: 155650, p: 'PLnTiu_mbcH70C5hJ9v1_gafg473rqktSj' },
                        { t: 'Парочка слідчих', g: 'detective', tv: 286700, s: [['1 сезон', 'PLnTiu_mbcH70e9waIetZFDGbq-ygnfJ3z'], ['2 сезон', 'PLV8Rd480fI5U']] },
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
                    title: 'Детективи', kind: 'series', genre: 'detective', items: [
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
            news: 'UUN1tlELysIAlqHKV8k8QX9g',
            collections: [
                {
                    title: 'Серіали', kind: 'series', genre: 'drama', items: [
                        { t: 'Кріпосна', tv: 110180, s: [['1 сезон', 'PL3rV8DRTZCZVJJoQKIiyXP1yqm9mTi-C_'], ['2 сезон', 'PL3rV8DRTZCZXJZtglVxnCs_7UrYpSafJb']] },
                        { t: 'Лікарі', tv: 330885, p: 'PL3rV8DRTZCZX_sl859G4welm20SeCh5Q-' },
                        { t: 'Просто Надія', tv: 250442, p: 'PL3rV8DRTZCZWs0pJsm6Ct_5ke_U2HrNt6' },
                        { t: 'Лікарка Ковальчук — 3 сезон', tv: 99523, p: 'PL3rV8DRTZCZVIQLmXGtliv5WcWeYQSa3m' },
                        { t: 'Колір пристрасті', tv: 213818, p: 'PL3rV8DRTZCZXE37zmxMYVZ7PLHzGrkZrm' },
                        { t: 'Колір помсти', p: 'PL3rV8DRTZCZXM4RDcMIG2Vjh16HxWSrHK' },
                        { t: 'Слідча', g: 'detective', tv: 288021, p: 'PL3rV8DRTZCZXhzoDclekMvQr7Q7Nwza6K' },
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
                    title: 'Серіали', kind: 'series', genre: 'drama', items: [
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
            collections: [
                {
                    title: 'Серіали', kind: 'series', genre: 'world', items: [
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
     * id — ключ для рейтингу; такий самий має бути у списку на сервері (server/src/index.js)
     * tmdb — id людини у TMDB: звідти беруться фото, фільми та серіали
     * shows — 'студія:Назва' з каталогу вище або окремий елемент { t, p | s }
     * dark — фото на чорному тлі: чорне на афіші зникає
     * crop — яку частину великого портрета показувати (object-position)
     * channel — власний YouTube-канал (логотип, якщо немає фото)
     * ================================================================== */
    var COMICS = [
        { id: 'zhydkov', name: 'Валерій Жидков', role: 'Стендап, Квартал 95', channel: 'UCPwW19wBoUxYb5VOXOrw14w', dark: true, shows: [{ t: 'Стендап на дивані', p: 'PLDLDOQwUMD3yCOR7c3SInoAlRDEw1III4' }, { t: 'Виступи у «Вечірньому Кварталі»', p: 'PLDLDOQwUMD3zKe2Gw_1v8R8TGsJkXz5_I' }, { t: 'Гуднайтшоу', p: 'PLDLDOQwUMD3wH955HK-1Z4ncPsoQRZgzS' }, 'kvartal:Чисто News'] },
        { id: 'mandziuk', name: 'Лєра Мандзюк', role: 'Стендап, Жіночий Квартал', tmdb: 6603953, channel: 'UCEsaVhg_yEhXW_H0BcMBnaw', shows: [{ t: 'Стендап Лєри Мандзюк', p: 'PLqxvhkkVGjnHYt_hxrSWayK5muPIoA3CA' }, { t: 'Жіночий Квартал — повні випуски', p: 'PLL9jC0Fs2ExnaSJfqlvokriRfJZKKrG5E' }] },
        { id: 'koshovyi', name: 'Євген Кошовий', role: 'Квартал 95', tmdb: 1018835, shows: ['kvartal:Вечірній Квартал — повні випуски', 'kvartal:Чисто News', 'kvartal:Слуга народу'] },
        { id: 'tkach', name: 'Юрій Ткач', role: 'Квартал 95', tmdb: 1688973, shows: ['kvartal:Одного разу під Полтавою', 'kvartal:Готель Галіція', 'standup:Країна У', 'kvartal:Вечірній Квартал — повні випуски'] },
        { id: 'shumko', name: 'Володимир Шумко', role: 'Стендап, імпровізація', tmdb: 3359244, shows: [{ t: 'Дуже Серйозна Розмова', p: 'PLVrhQ2lEtHFs' }, { t: 'Територіальна освіта', p: 'PLdY0gE3qXtODt8SdzPzLJLM0K5j9_AYwa' }, { t: 'Шоу історій', p: 'PLL7-GqOPKeYP17DIW_a0RX8KvWxt9M_Ww' }, 'standup:Improv Live Show'] },
        { id: 'pikalov', name: 'Олександр Пікалов', role: 'Квартал 95', tmdb: 1722874, shows: ['kvartal:Вечірній Квартал — повні випуски', 'kvartal:Слуга народу'] },
        { id: 'lastochkin', name: 'Ігор Ласточкін', role: 'Ліга Сміху, Країна У', tmdb: 2099894, shows: ['kvartal:Ліга Сміху', 'standup:Країна У', 'kvartal:Готель Галіція'] },
        { id: 'astafieva', name: 'Даша Астаф\'єва', role: 'Акторка комедій, співачка', tmdb: 1706417, crop: '50% 50%', shows: [] },
        { id: 'tymoshenko', name: 'Антон Тимошенко', role: 'Стендап', tmdb: 3656713, shows: ['standup:Підпільний Стендап'] },
        { id: 'baidak', name: 'Василь Байдак', role: 'Стендап', tmdb: 4151700, channel: 'UCDJv3_4ptPjgHSWJ_f30KaA', shows: [{ t: 'Український стендап', p: 'PLkblArNzUTlxRq-Ah6Wte_FLDSeok9jtV' }, { t: 'Цейво подкаст', s: [['1 сезон', 'PLkblArNzUTly2eE84BwRU7xDNbgd9AyEB'], ['2 сезон', 'PLkblArNzUTlyt9mHKjdvJm31m1vmL8KY5']] }] },
        { id: 'shchehel', name: 'Андрій Щегель', role: 'Стендап', channel: 'UCE3bpZGD2cuyETsGM02p5cA', shows: [] },
        { id: 'kravets', name: 'Олена Кравець', role: 'Квартал 95', tmdb: 1722846, shows: ['kvartal:Вечірній Квартал — повні випуски', 'kvartal:Жіночий Квартал', 'kvartal:Слуга народу'] },
        { id: 'bulitko', name: 'Вікторія Булітко', role: 'Дизель Шоу', tmdb: 2463733, shows: ['diesel:Дизель Шоу — найкращі номери', 'kvartal:Байки Митяя'] },
        { id: 'prytula', name: 'Сергій Притула', role: 'Вар\'яти', tmdb: 1261201, shows: ['novyi:Вар\'яти', { t: 'Сергій Притула у «Вар\'яти-шоу»', p: 'PLtaCSRdfmTUjndJUpiKjRnyR7sY8R8DNx' }, 'novyi:Хто зверху?'] },
        { id: 'danylko', name: 'Андрій Данилко', role: 'Вєрка Сердючка', tmdb: 813882, shows: [] },
        { id: 'krutoholov', name: 'Єгор Крутоголов', role: 'Дизель Шоу', tmdb: 4335388, shows: ['diesel:Дизель Шоу — найкращі номери', 'diesel:На трьох', 'diesel:Папаньки'] },
        { id: 'soponaru', name: 'Ірина Сопонару', role: 'Країна У', tmdb: 1688972, shows: ['kvartal:Одного разу під Полтавою', 'kvartal:Готель Галіція', 'standup:Країна У'] },
        { id: 'hevko', name: 'Віктор Гевко', role: 'Країна У', tmdb: 1688974, shows: ['kvartal:Одного разу під Полтавою', 'kvartal:Танька і Володька', 'kvartal:Готель Галіція', 'standup:Країна У'] },
        { id: 'stadnytskyi', name: 'Тарас Стадницький', role: 'Країна У', tmdb: 2977484, shows: ['standup:Країна У', 'kvartal:Готель Галіція'] },
        { id: 'ivanytsia', name: 'Олег Іваниця', role: 'Дизель Шоу', tmdb: 1314502, shows: ['diesel:Дизель Шоу — найкращі номери'] },
        { id: 'hlushchenko', name: 'Яна Глущенко', role: 'Дизель Шоу', tmdb: 2379515, shows: ['diesel:Дизель Шоу — найкращі номери'] },
        { id: 'zadniprovskyi', name: 'Назар Задніпровський', role: 'Комедійний актор', tmdb: 2143247, shows: [] },
        { id: 'zhohlo', name: 'Володимир Жогло', role: 'Вар\'яти', tmdb: 6603811, shows: ['novyi:Вар\'яти', { t: 'Володимир Жогло у «Вар\'яти-шоу»', p: 'PLtaCSRdfmTUhOy22a4vVY5-hK906RIau9' }] },
        { id: 'velykyi', name: 'Юрій Великий', role: 'Пародист', tmdb: 5846777, channel: 'UCwDF_86MbmsQp7cBtgIflJg', shows: [{ t: 'Сміємось — отже, не здаємось', p: 'PLxo5kyp72KUST4KsYrdGJyHEC_1HA9HNX' }, { t: 'Легендарні пародії', p: 'PLxo5kyp72KUQs6-HZcVsJn9rDX__-EqoP' }] },
        { id: 'kazanin', name: 'Степан Казанін', role: 'Квартал 95', tmdb: 5125545, shows: ['kvartal:Вечірній Квартал — повні випуски', 'standup:Improv Live Show'] },
        { id: 'smoryhin', name: 'Євген Сморигін', role: 'Дизель Шоу', tmdb: 6676459, shows: ['diesel:Дизель Шоу — найкращі номери', 'diesel:На трьох'] },
        { id: 'berezhok', name: 'Олександр Бережок', role: 'Дизель Шоу', tmdb: 6679846, shows: ['diesel:Дизель Шоу — найкращі номери', 'diesel:На трьох'] },
        { id: 'hashenko', name: 'Євген Гашенко', role: 'Дизель Шоу', tmdb: 6679958, shows: ['diesel:Дизель Шоу — найкращі номери'] },
        { id: 'poplavska', name: 'Марина Поплавська', role: 'Дизель Шоу, 1970–2018', tmdb: 6680767, shows: ['diesel:Дизель Шоу — найкращі номери'] },
        { id: 'zelenskyi', name: 'Володимир Зеленський', role: 'Квартал 95 до 2019 року', tmdb: 139459, shows: ['kvartal:Вечірній Квартал — повні випуски', 'kvartal:Слуга народу'] }
    ];

    /* Ряд «Популярні шоу» на початку сторінки */
    var TOP_SHOWS = ['mama:Мамахохотала Шоу', 'kvartal:Ліга Сміху', 'diesel:Дизель Шоу — найкращі номери', 'novyi:Вар\'яти', 'kvartal:Вечірній Квартал — повні випуски', 'standup:Підпільний Стендап', 'kvartal:Ігри Приколів', 'standup:Країна У', 'novyi:VIP Тернопіль 2025', 'diesel:На трьох', 'novyi:Розсміши коміка по-новому', 'kvartal:Чисто News', 'standup:Improv Live Show'];

    /* 'студія:Назва' → { it, st } */
    function resolveItem(ref) {
        if (typeof ref !== 'string') return { it: ref, st: null };
        var pos = ref.indexOf(':'), st = findStudio(ref.slice(0, pos)), title = ref.slice(pos + 1), found = null;
        st.collections.forEach(function (c) { c.items.forEach(function (it) { if (it.t === title) found = it; }); });
        return found ? { it: found, st: st } : null;
    }

    /* ------------------------------ стилі ------------------------------
     * Темна сцена комедійного клубу: фіолетова завіса, фото коміка в промені, жовтий акцент.
     * Зверху — меню з іконками. Елемент у фокусі має жовтий обідок.
     */
    var BASE = (function () {
        var me = document.currentScript && document.currentScript.src;
        return /studio_shows\.js/.test(me || '') ? me.replace(/studio_shows\.js.*$/, '') : 'https://fikus-sup4ik.github.io/lampa-studio-shows/';
    })();

    var EASE = 'cubic-bezier(0.23,1,0.32,1)';
    var INK = '#1a0b2e', NIGHT = '#0a0414', PANEL = '#1a0d2c', VIOLET = '#7a22e8', GOLD = '#ffc928', TONGUE = '#ff5a6e';
    var FONT = 'font-family:"Montserrat","Inter",sans-serif;font-weight:800;font-style:italic;';
    var RING = 'box-shadow:0 0 0 .16em ' + NIGHT + ',0 0 0 .38em ' + GOLD + ';';
    var EDGE = 'box-shadow:inset 0 0 0 .08em rgba(205,160,255,.22);';

    /* Контур літер тінями: працює і на старих телевізорах */
    function outline(em) {
        var out = [];
        for (var i = 0; i < 16; i++) out.push((em * Math.cos(i * Math.PI / 8)).toFixed(3) + 'em ' + (em * Math.sin(i * Math.PI / 8)).toFixed(3) + 'em 0 ' + INK);
        return 'text-shadow:' + out.join(',') + ';';
    }

    function fontFace(name, file, weight, style) {
        return ['cyrillic', 'latin'].map(function (part) {
            return '@font-face{font-family:"' + name + '";font-weight:' + weight + ';font-style:' + (style || 'normal') + ';font-display:swap;src:url(' + BASE + 'fonts/' + file + '-' + part + '.woff2) format("woff2");unicode-range:' +
                (part === 'latin' ? 'U+0000-00FF,U+02BC,U+2000-206F' : 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116') + '}';
        }).join('\n');
    }

    /* Фото розчиняється у сцені по краях */
    function fade(shape) { return '-webkit-mask-image:' + shape + ';mask-image:' + shape + ';'; }

    var CLOCK = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#c9b8dd" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>') + '")';

    var CSS = [
        fontFace('Montserrat', 'montserrat', '800', 'italic'),
        fontFace('Inter', 'inter', '400 700'),

        '.ss-root{position:relative;min-height:100vh;overflow:hidden;color:#fff;font-family:"Inter",sans-serif;font-weight:400}',
        /* сцена на весь екран, разом із шапкою Lampa */
        'body.ss-open .wrap__content{background:' + NIGHT + '}',
        'body.ss-open .head{background:linear-gradient(90deg,rgba(122,34,232,0) 35%,rgba(122,34,232,.3) 66%,rgba(122,34,232,.12)),' + NIGHT + '}',
        'body.ss-open .navigation-bar__body{background:' + INK + ' !important}',

        /* меню з іконками зверху */
        '.ss-tabs{position:relative;z-index:5;display:flex;padding:.55em 1.6em;overflow-x:auto;scrollbar-width:none;background:' + NIGHT + '}',
        '.ss-tabs::-webkit-scrollbar{display:none}',
        '.ss-tab{display:flex;align-items:center;flex-shrink:0;height:2.7em;padding:0 .62em;margin-right:.25em;border-radius:.8em;white-space:nowrap}',
        '.ss-tab svg{width:1.5em;height:1.5em;flex-shrink:0}',
        '.ss-tab span{margin-left:.4em;font-size:1em;font-weight:600}',
        '@media (min-width:768px){.ss-tab:first-child span,.ss-tab:last-child span{display:none}}', // лупа й шестерня без підпису: інакше рядок не вміщається
        '.ss-tab--heart svg{color:#ff6fa8}',
        '.ss-tab--heart.focus svg{color:inherit}',
        '.ss-tab--on{background:linear-gradient(135deg,#a13bff,#6d18d6)}',
        '.ss-tab.focus{background:' + GOLD + ';color:' + INK + '}',

        '.ss-page{padding:0 0 5em}',
        '.ss-root > .scroll > .scroll__content{padding:0}',
        '.ss-pane{animation:ss-fade 160ms ease both}',

        /* афіша коміка */
        '.ss-hero{position:relative;height:19em;overflow:hidden;background:' + NIGHT + '}',
        '.ss-hero__set{position:absolute;left:0;top:0;right:0;bottom:0;background:' +
            'linear-gradient(90deg,' + NIGHT + ',rgba(10,4,20,0) 42%),' +
            'linear-gradient(0deg,' + NIGHT + ' 2%,rgba(10,4,20,0) 45%),' +
            'repeating-linear-gradient(95deg,rgba(214,120,255,.17) 0,rgba(60,8,110,.1) 1.1em,rgba(20,2,45,.42) 2.3em,rgba(120,30,190,.1) 3.4em,rgba(214,120,255,.17) 4.6em),' +
            'radial-gradient(ellipse 48% 95% at 68% 25%,#8a1fc9,#3a0b6b 62%,#170629)}',
        '.ss-hero__stage{position:absolute;left:0;top:0;right:0;bottom:0}',
        '.ss-hero__photo,.ss-hero__ghost{position:absolute;overflow:hidden;isolation:isolate;animation:ss-fade 240ms ease both}',
        '.ss-hero__photo{right:14em;top:0;width:24em;height:19em;' + fade('radial-gradient(ellipse 50% 74% at 50% 44%,#000 58%,transparent 100%)') + '}',
        '.ss-hero__ghost{right:33em;top:1em;width:17em;height:18em;opacity:.38;transform:scaleX(-1) rotate(4deg);' + fade('radial-gradient(ellipse 50% 60% at 50% 46%,#000 35%,transparent 100%)') + '}',
        '.ss-hero__photo img,.ss-hero__ghost img{width:100%;height:100%;object-fit:cover;object-position:50% 12%;display:block}',
        '.ss-hero__initials{width:100%;height:100%;display:flex;align-items:center;justify-content:center;' + FONT + 'font-size:6em}',
        /* світле тло фото стає фіолетовим, обличчя лишається природним */
        '@supports (mix-blend-mode:multiply){' +
            '.ss-hero__photo.ss-lit:after,.ss-hero__ghost.ss-lit:after,.ss-comic__photo.ss-lit:after{content:"";position:absolute;left:0;top:0;right:0;bottom:0;mix-blend-mode:multiply}' +
            '.ss-hero__photo.ss-lit:after{background:radial-gradient(ellipse 32% 62% at 50% 44%,#fff 45%,#8b2ae0 100%)}' +
            '.ss-hero__photo--dark{mix-blend-mode:screen;filter:brightness(1.35)}.ss-hero__photo--dark.ss-lit:after{display:none}' +
            '.ss-hero__ghost.ss-lit:after{background:#a63dff}' +
            '.ss-comic__photo.ss-lit:after{background:radial-gradient(ellipse 46% 68% at 50% 45%,#fff 50%,#8b35dd 100%)}}',
        '.ss-hero__edge{position:absolute;left:0;right:0;bottom:0;height:5em;background:linear-gradient(0deg,' + NIGHT + ',rgba(10,4,20,0))}',
        '.ss-doodle{position:absolute;fill:none;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}',
        '.ss-doodle--crown{right:5.2em;top:4.6em;width:8.6em;height:6.6em;stroke:#fff;stroke-width:3;transform:rotate(9deg)}',
        '.ss-doodle--crown .ss-glow{stroke:#c14dff;stroke-width:9;opacity:.55}',
        '.ss-doodle--crown .ss-glow + .ss-glow{stroke-width:17;opacity:.22}',
        '.ss-doodle--arrow{right:34.5em;top:10.6em;width:6em;height:4.6em;stroke:' + GOLD + ';stroke-width:4}',
        '.ss-doodle--rays{right:44.5em;top:9.6em;width:3.6em;height:4em;stroke:' + GOLD + ';stroke-width:5}',
        '.ss-hero__body{position:relative;z-index:2;padding:1.1em 0 0 2.4em}',
        '.ss-hero__label{display:inline-flex;align-items:center;padding:.35em .9em .35em .7em;margin-left:-.7em;border:.1em solid ' + GOLD + ';border-radius:2em;background:rgba(26,11,46,.8);font-size:1.15em;font-weight:700;line-height:1.3;transform:rotate(-2deg)}',
        '.ss-hero__label svg{width:1.7em;height:1.3em;margin-right:.5em;fill:' + GOLD + '}',
        '.ss-hero__name{' + FONT + 'font-size:3.5em;line-height:1;margin:.22em 0 .3em;transform:rotate(-2deg);transform-origin:0 100%;white-space:nowrap}',
        '.ss-hero__name b{display:block;font-weight:800;color:' + GOLD + ';padding-left:.9em}',
        '.ss-hero__role{font-size:1.15em;line-height:1.35;color:#e4d8f2}',
        '.ss-hero__info{display:flex;align-items:center;min-height:2.4em;margin-bottom:.6em}',
        '.ss-hero__info .ss-hero__role:after{content:"";display:inline-block;width:.09em;height:1.1em;margin:0 .9em;vertical-align:-.2em;background:rgba(205,160,255,.45)}',
        '.ss-dots{position:absolute;z-index:2;right:24.2em;bottom:.6em;display:flex}',
        '.ss-dots i{width:.55em;height:.55em;margin:0 .3em;border-radius:1em;background:rgba(255,255,255,.35)}',
        '.ss-dots .ss-dots__on{width:1.3em;background:#fff}',
        '.ss-next{position:absolute;z-index:3;right:1.4em;top:50%;width:2.8em;height:2.8em;margin-top:-1.4em;border-radius:50%;background:rgba(26,11,46,.85);' + EDGE + 'display:flex;align-items:center;justify-content:center}',
        '.ss-next svg{width:1.5em;height:1.5em}',
        '.ss-next.focus{' + RING + '}',

        '.ss-score{display:flex;align-items:center}',
        '.ss-score__face{width:1.9em;height:1.9em;margin-right:.45em;flex-shrink:0}',
        '.ss-face{display:block;width:100%;height:100%}',
        '.ss-score__num{font-weight:700;font-size:1.35em;margin-right:.45em}',
        '.ss-score__text{font-size:1em;line-height:1.3;color:#c9b8dd}',

        /* кнопки */
        '.ss-actions{display:flex;flex-wrap:wrap}',
        '.ss-btn{display:inline-flex;align-items:center;min-height:2.7em;padding:.4em 1.15em;margin:0 .85em .7em 0;box-sizing:border-box;border-radius:.7em;background:rgba(26,13,44,.85);' + EDGE + 'color:#fff;font-size:1.1em;font-weight:600;line-height:1.2;transition:transform 140ms ' + EASE + '}',
        '.ss-btn svg{width:1.45em;height:1.45em;margin-right:.55em;flex-shrink:0}',
        '.ss-btn--main,.ss-btn--on{background:linear-gradient(135deg,#9a35ff,#6414d8);box-shadow:none}',
        '.ss-btn.focus{' + RING + 'transform:scale(1.04)}',
        '.ss-btn:active,.ss-tab:active{transform:scale(.97)}',

        /* ряди */
        '.ss-line{position:relative;z-index:1;margin-bottom:.1em}',
        '.ss-line__head{display:flex;align-items:center;padding:0 2.4em}',
        '.ss-line__title{font-size:1.55em;font-weight:700;line-height:1.3}',
        '.ss-line__logo{width:2.4em;height:2.4em;border-radius:50%;object-fit:cover;margin-right:.7em}',
        '.ss-line .scroll__body{white-space:nowrap;padding:.7em 0 1em .9em}',
        '.ss-line .scroll__body > *{display:inline-block;vertical-align:top;white-space:normal}',

        /* відео, серіали, постери */
        '.ss-card,.ss-studio{position:relative;box-sizing:border-box;border-radius:.9em;transition:transform 140ms ' + EASE + '}',
        '.ss-card{width:17.6em;margin-right:1.1em;background:' + PANEL + '}',
        '.ss-card__img{position:relative;width:100%;height:9.9em;overflow:hidden;border-radius:.9em .9em 0 0;background:#2b1249}',
        '.ss-card__img img{width:100%;height:100%;object-fit:cover;display:block}',
        '.ss-card__badge{position:absolute;right:.5em;bottom:.5em;padding:.2em .55em;border-radius:.5em;background:rgba(10,4,20,.85);font-size:.95em;font-weight:600;font-variant-numeric:tabular-nums}',
        '.ss-card__foot{display:flex;align-items:flex-start;padding:.75em .8em .8em}',
        '.ss-card__text{min-width:0;flex:1}',
        '.ss-card__logo{width:2.2em;height:2.2em;border-radius:50%;object-fit:cover;margin-right:.6em;flex-shrink:0}',
        '.ss-card__noimg{position:absolute;left:0;top:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:1em;font-size:1.2em;font-weight:700}',
        '.ss-card__title{font-size:1.05em;font-weight:600;line-height:1.3;height:2.6em;overflow:hidden;word-wrap:break-word}',
        '.ss-card__meta{font-size:.95em;color:#c9b8dd;margin-top:.25em;min-height:1.2em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.ss-card--poster{width:11.6em}',
        '.ss-card--poster .ss-card__img{height:16em}',

        /* «Популярні шоу»: обкладинка на всю картку, назва знизу */
        '.ss-card--show{width:14.6em;margin-right:1em;box-shadow:0 0 0 .08em rgba(205,160,255,.3)}',
        '.ss-card--show .ss-card__img{height:8.6em;border-radius:.9em}',
        '.ss-card--show .ss-card__foot{position:absolute;left:0;right:0;bottom:0;padding:2.6em .8em .6em;border-radius:0 0 .9em .9em;background:linear-gradient(0deg,rgba(26,5,50,.97) 25%,rgba(26,5,50,0))}',
        '.ss-card--show .ss-card__title{' + FONT + 'font-size:1.2em;line-height:1.12;height:auto;max-height:2.3em;' + outline(.04) + '}',
        '.ss-card--show .ss-card__meta,.ss-card--show .ss-card__logo,.ss-card--show .ss-card__badge{display:none}',

        /* «Нові випуски»: кадр ліворуч, назва й тривалість праворуч */
        '.ss-card--row{display:inline-flex !important;width:18.4em;height:5.4em;margin-right:1em;overflow:hidden;' + EDGE + '}',
        '.ss-card--row .ss-card__img{position:static;width:7.4em;height:100%;flex-shrink:0;border-radius:.9em 0 0 .9em}',
        '.ss-card--row .ss-card__foot{flex:1;min-width:0;padding:.65em .8em}',
        '.ss-card--row .ss-card__title{font-size:.98em;font-weight:500}',
        '.ss-card--row .ss-card__meta,.ss-card--row .ss-card__logo{display:none}',
        '.ss-card--row .ss-card__badge{right:.7em;bottom:.45em;padding:0 0 0 1.4em;background:' + CLOCK + ' 0 50%/1.1em no-repeat;color:#c9b8dd;font-weight:400}',

        /* коміки */
        '.ss-comic{position:relative;width:7.7em;margin-right:1em;text-align:center;transition:transform 140ms ' + EASE + '}',
        '.ss-comic__photo{position:relative;height:6.4em;overflow:hidden;isolation:isolate;border-radius:.8em;background:linear-gradient(160deg,#6d1fb8,#2b0d4e);display:flex;align-items:center;justify-content:center}',
        '.ss-comic__photo span{' + FONT + 'font-size:2.2em}',
        '.ss-comic__photo img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:50% 14%}',
        '.ss-comic__info{margin-top:.5em}',
        '.ss-comic__name{font-size:.98em;font-weight:500;line-height:1.25}',
        '.ss-comic__role{display:none;font-size:.95em;margin-top:.2em;color:#c9b8dd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.ss-rate{position:absolute;z-index:1;right:.3em;top:.3em;display:flex;align-items:center;padding:.15em .45em .15em .2em;border-radius:2em;background:rgba(10,4,20,.82);font-size:.9em;font-weight:600;font-variant-numeric:tabular-nums}',
        '.ss-rate:empty{display:none}',
        '.ss-rate svg{width:1.4em;height:1.4em;margin-right:.3em}',
        '.ss-comic--all .ss-comic__photo{height:9.4em;flex-direction:column;background:' + PANEL + ';' + EDGE + 'font-size:1em;font-weight:500}',
        '.ss-comic--all svg{width:2.2em;height:2.2em;margin-bottom:.7em}',

        '.ss-card.focus,.ss-studio.focus{z-index:2;transform:scale(1.05);' + RING + '}',
        '.ss-comic.focus{z-index:2;transform:scale(1.06)}',
        '.ss-comic.focus .ss-comic__photo{' + RING + '}',
        '.ss-comic.focus .ss-comic__name{color:' + GOLD + '}',

        /* студії */
        '.ss-studio{display:flex;align-items:center;width:calc(33.33% - 1.1em);margin-right:1.1em;padding:1.2em;background:' + PANEL + ';' + EDGE + '}',
        '.ss-badge{position:relative;overflow:hidden;width:4.6em;height:4.6em;border-radius:50%;display:flex;align-items:center;justify-content:center;background:' + VIOLET + ';font-weight:700;margin-right:1em;flex-shrink:0}',
        '.ss-badge img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}',
        '.ss-studio__name{font-size:1.25em;font-weight:700;line-height:1.25}',
        '.ss-studio__tag{font-size:1em;line-height:1.35;margin-top:.3em;color:#c9b8dd}',

        /* сітка та заголовки сторінок */
        '.ss-grid{display:flex;flex-wrap:wrap;padding:.9em 0 2em 2.4em}',
        '.ss-grid > *{margin-bottom:1.3em}',
        '.ss-grid .ss-card{width:calc(25% - 1.1em)}',
        '.ss-grid .ss-comic{width:calc(16.66% - 1em)}',
        '.ss-grid .ss-comic__photo{height:11em}',
        '.ss-grid .ss-comic__photo span{font-size:3.4em}',
        '.ss-grid .ss-comic__name{font-size:1.12em;font-weight:600}',
        '.ss-grid .ss-comic__role{display:block}',
        '.ss-grid .ss-rate{font-size:1.05em}',
        '.ss-pane > .ss-line:first-child{padding-top:.8em}',
        '.ss-head{display:flex;align-items:center;padding:1em 2.4em 1.1em}',
        '.ss-head__title{' + FONT + 'font-size:2.3em;line-height:1.15;word-wrap:break-word}',
        '.ss-head__sub{font-size:1.1em;margin-top:.3em;color:#c9b8dd}',
        '.ss-tools{display:flex;flex-wrap:wrap;padding:1em 2.4em .2em}',
        '.ss-note{margin:1em 2.4em;padding:1em 1.3em;font-size:1.15em;line-height:1.45;max-width:32em;background:' + PANEL + ';border-radius:.9em}',

        /* вікна: сміхометр і «Розсміши мене» */
        '.ss-modal{position:fixed;left:0;top:0;right:0;bottom:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(6,2,14,.82);color:#fff;font-family:"Inter",sans-serif;animation:ss-fade 160ms ease both}',
        '.ss-modal__box{position:relative;width:42em;max-width:calc(100% - 2em);box-sizing:border-box;padding:2em 1.6em 1.4em;border-radius:1.6em;background:radial-gradient(ellipse 80% 90% at 50% 0,#5b139b,#210a3d 75%);box-shadow:inset 0 0 0 .1em rgba(205,160,255,.4);text-align:center;animation:ss-rise 240ms ' + EASE + ' both}',
        '.ss-modal__title{' + FONT + 'font-size:2em;line-height:1.2}',
        '.ss-modal__sub{font-size:1.1em;margin-top:.3em;color:#e4d8f2}',
        '.ss-faces{display:flex;justify-content:center;margin:1.4em 0 .7em}',
        '.ss-pick{width:6em;height:6em;margin:0 .45em;opacity:.85;transition:transform 140ms ' + EASE + '}',
        '.ss-pick--on{opacity:1;transform:rotate(-6deg) scale(1.24)}',
        '.ss-modal__word{' + FONT + 'font-size:1.5em;line-height:1.3;min-height:1.4em;padding-top:.35em;color:' + GOLD + '}',
        '.ss-modal__word .ss-modal__sub{font-family:"Inter",sans-serif;font-weight:400;font-style:normal;font-size:.76em;line-height:1.35}',
        '.ss-modal__word--small{font-family:inherit;font-weight:600;font-style:normal;font-size:1.15em;color:#fff}',
        '.ss-modal__foot{display:flex;flex-wrap:wrap;justify-content:center;margin-top:1.1em}',
        '.ss-modal__foot .ss-btn{margin:0 .45em .6em}',
        '.ss-drum{width:16em;height:16em;margin:1.1em auto .8em;box-sizing:border-box;overflow:hidden;border:.25em solid ' + GOLD + ';border-radius:1.4em;background:#2b1249}',
        '.ss-drum img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 15%}',
        '.ss-qr{width:18em;margin:1.1em auto .7em;padding:.9em;box-sizing:border-box;border-radius:1.4em;background:#fff;color:' + INK + '}',
        '.ss-qr img{display:block;width:100%}',
        '.ss-link{font-size:1.15em;font-weight:600;color:' + GOLD + ';word-break:break-all}',
        '.ss-drum--win{animation:ss-pop 320ms ' + EASE + ' both}',
        '.ss-ha{position:absolute;left:50%;top:50%;margin:-.6em 0 0 -.9em;' + FONT + 'color:' + GOLD + ';' + outline(.07) + 'pointer-events:none;opacity:0}',
        '.ss-ha:nth-child(3n){color:#fff}',
        '.ss-ha:nth-child(3n+1){color:#d08aff}',

        '@keyframes ss-fade{from{opacity:0}}',
        '@keyframes ss-rise{from{opacity:0;transform:translateY(1em) scale(.95)}}',
        '@keyframes ss-pop{from{transform:scale(.88)}60%{transform:scale(1.05)}to{transform:scale(1)}}',

        '@media (max-width:767px){',
        '.ss-tabs{padding:.5em 1em}',
        '.ss-tab{height:2.9em;background:' + PANEL + '}',
        '.ss-tab--on{background:linear-gradient(135deg,#a13bff,#6d18d6)}',
        '.ss-hero{height:auto;padding-top:15.5em}',
        '.ss-hero__photo{right:0;width:22em;height:19em}',
        '.ss-hero__ghost{right:auto;left:-2em;top:1em;width:13em;height:15em}',
        '.ss-hero__set{background:linear-gradient(0deg,' + NIGHT + ' 35%,rgba(10,4,20,0) 75%),repeating-linear-gradient(95deg,rgba(214,120,255,.17) 0,rgba(60,8,110,.1) 1.1em,rgba(20,2,45,.42) 2.3em,rgba(120,30,190,.1) 3.4em,rgba(214,120,255,.17) 4.6em),radial-gradient(ellipse 90% 60% at 60% 20%,#8a1fc9,#3a0b6b 62%,#170629)}',
        '.ss-hero__edge{bottom:auto;top:10em;height:9.2em}',
        '.ss-hero__body{padding:0 1.3em .8em}',
        '.ss-hero__label{margin-left:0}',
        '.ss-hero__name{font-size:2.9em}',
        '.ss-hero__info{flex-wrap:wrap}',
        '.ss-doodle--crown{right:auto;left:1.2em;top:2em;width:6em;height:4.6em;transform:rotate(-9deg)}',
        '.ss-doodle--arrow{right:17em;top:9em;width:4.6em;height:3.5em}',
        '.ss-doodle--rays{display:none}',
        '.ss-next{top:7em;right:.8em}',
        '.ss-dots{bottom:auto;top:17em;left:auto;right:1.2em}',
        '.ss-line__head{padding:0 1.3em}',
        '.ss-line .scroll__body{padding-left:0}',
        '.ss-line__title{font-size:1.4em}',
        '.ss-grid{padding-left:1.3em}',
        '.ss-grid .ss-card{width:calc(50% - 1.1em)}',
        '.ss-grid .ss-comic{width:calc(50% - 1em)}',
        '.ss-grid .ss-comic__photo{height:14em}',
        '.ss-grid .ss-card__img{height:7.6em}',
        '.ss-grid .ss-card--poster .ss-card__img{height:15em}',
        '.ss-studio{width:calc(100% - 1.1em)}',
        '.ss-head{padding:1em 1.3em}',
        '.ss-head__title{font-size:1.7em}',
        '.ss-tools{padding:.8em 1.3em .2em}',
        '.ss-note{margin:1em 1.3em}',
        '.ss-modal__box{padding:1.4em .6em 1em}',
        '.ss-modal__title{font-size:1.6em}',
        '.ss-pick{width:4.1em;height:4.1em;margin:0 .3em}',
        '.ss-drum{width:14em;height:14em}',
        '}',

        'body.no--animation .ss-pane,body.no--animation .ss-modal,body.no--animation .ss-modal__box,body.no--animation .ss-hero__photo,body.no--animation .ss-hero__ghost,body.no--animation .ss-drum--win{animation:none}',
        '@media (prefers-reduced-motion:reduce){.ss-modal__box{animation-name:ss-fade}.ss-drum--win{animation:none}.ss-card,.ss-comic,.ss-studio,.ss-pick,.ss-btn{transition:none}}'
    ].join('\n');

    /* Обличчя сміхометра: 1 — не смішно, 5 — до сліз */
    function face(n, color) {
        n = Math.max(1, Math.min(5, Math.round(n)));
        var line = ' fill="none" stroke="' + INK + '" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"';
        var laugh = '<path d="M20 54h60a30 30 0 0 1-60 0Z" fill="' + INK + '"/><path d="M34 77a19 13 0 0 1 32 0 30 30 0 0 1-32 0Z" fill="' + TONGUE + '"/>';
        var inner = [
            '<path d="M25 42h16M59 42h16M34 68h32"' + line + '/>',
            '<circle cx="33" cy="42" r="6" fill="' + INK + '"/><circle cx="67" cy="42" r="6" fill="' + INK + '"/><path d="M34 69q14 2 30-7"' + line + '/>',
            '<circle cx="33" cy="42" r="6" fill="' + INK + '"/><circle cx="67" cy="42" r="6" fill="' + INK + '"/><path d="M29 60q21 21 42 0"' + line + '/>',
            '<path d="M23 42q9-12 18 0M59 42q9-12 18 0"' + line + '/>' + laugh,
            '<path d="M22 32l17 8-17 7M78 32l-17 8 17 7"' + line + '/>' + laugh + '<path d="M13 50q-12 16-3 22 10 2 11-9ZM87 50q12 16 3 22-10 2-11-9Z" fill="#4cc9ff" stroke="' + INK + '" stroke-width="4"/>'
        ][n - 1];
        return '<svg class="ss-face" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="' + (color || ['#a9d8ff', '#d5ec7d', '#ffd91a', '#ffc21f', '#ffa53c'][n - 1]) + '" stroke="' + INK + '" stroke-width="6"/>' + inner + '</svg>';
    }

    var CROWN = 'M8 62L4 18l24 20L48 6l18 34 28-18-10 42Z';
    var DOODLES = '<svg class="ss-doodle ss-doodle--crown" viewBox="-10 -6 118 82"><path class="ss-glow" d="' + CROWN + '"/><path class="ss-glow" d="' + CROWN + '"/><path d="' + CROWN + '"/></svg>' +
        '<svg class="ss-doodle ss-doodle--rays" viewBox="0 0 60 66"><path d="M22 6l32 14M4 34h46M18 60l34-13"/></svg>' +
        '<svg class="ss-doodle ss-doodle--arrow" viewBox="0 0 100 76"><path d="M4 70Q26 26 90 16M68 6l24 10-15 21"/></svg>';

    var ICONS = {
        home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-7 8 7v8a1.5 1.5 0 0 1-1.5 1.5H15V15H9v5.5H5.5A1.5 1.5 0 0 1 4 19Z"/></svg>',
        shows: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8 3l4 4 4-4M16.5 11v.01M16.5 14.5v.01"/></svg>',
        series: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="12" rx="2.5"/><path d="M5.5 5h13M8 2.5h8"/></svg>',
        movies: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7.5 4v16M16.5 4v16M3 9h4.5M3 15h4.5M16.5 9H21M16.5 15H21M7.5 12h9"/></svg>',
        cartoons: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="14" r="7"/><circle cx="5.5" cy="6.5" r="3"/><circle cx="18.5" cy="6.5" r="3"/><path d="M9.5 13v.01M14.5 13v.01M9.5 16.5q2.5 2 5 0"/></svg>',
        comics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2.5" width="6" height="11.5" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7"/></svg>',
        laugh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5q8 3 16 0v7q0 6.500-8 9-8-2.500-8-9Z"/><path d="M7.500 10q1.500-1.200 3 0M13.500 10q1.500-1.200 3 0M8 14q4 3.500 8 0"/></svg>',
        studios: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500"/></svg>',
        find: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/></svg>',
        heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.500S3 15 3 8.800A4.800 4.800 0 0 1 12 6.500a4.800 4.800 0 0 1 9 2.300c0 6.200-9 11.700-9 11.700Z"/></svg>',
        gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4A2 2 0 0 0 4 9.900l.2.1a2 2 0 0 1 1 1.700v.6a2 2 0 0 1-1 1.700l-.2.1a2 2 0 0 0-.7 2.700l.2.4a2 2 0 0 0 2.700.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.700v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.700l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.700-.7l.2-.4a2 2 0 0 0-.7-2.700l-.2-.1a2 2 0 0 1-1-1.700v-.6a2 2 0 0 1 1-1.700l.2-.1a2 2 0 0 0 .7-2.700l-.2-.4a2 2 0 0 0-2.700-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.700V4a2 2 0 0 0-2-2Z"/><circle cx="12" cy="12" r="3"/></svg>',
        info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.500v.01"/></svg>',
        next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
        open: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12.5-7.5L7 4.5Z"/></svg>',
        search: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 2a8 8 0 1 0 4.9 14.3l5.4 5.4 1.4-1.4-5.4-5.4A8 8 0 0 0 10 2Zm0 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12Z"/></svg>',
        youtube: '<svg viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm6 4v6l5.2-3L10 9Z"/></svg>'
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

    function tmdbImg(path, size) {
        if (!path) return '';
        size = size || 'w300';
        if (Lampa.TMDB.image) return Lampa.TMDB.image('t/p/' + size + path);
        return 'https://image.tmdb.org/t/p/' + size + path;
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

    /* ------------------------------ рейтинг коміків ------------------------------
     * Спільні оцінки глядачів зберігає маленький сервер (папка server у репозиторії).
     * Надсилається лише комік, оцінка 1–5 і випадковий код пристрою.
     */
    var RATE_API = 'https://lampa-comic-rating.historylampic.workers.dev';
    var RATE_WORDS = ['Оберіть оцінку', 'Не моє', 'Слабко', 'Нормально', 'Смішно', 'До сліз'];
    var ratings = {}, ratingsTime = 0;

    function rateRequest(method, path, body, done, fail) {
        var x = new XMLHttpRequest();
        x.open(method, RATE_API + path, true);
        x.timeout = 8000;
        x.onload = function () {
            var data = null;
            try { data = JSON.parse(x.responseText); } catch (e) {}
            if (x.status === 200 && data) done(data);
            else fail(x.status);
        };
        x.onerror = x.ontimeout = function () { fail(0); };
        x.send(body ? JSON.stringify(body) : null);
    }

    function deviceId() {
        var id = Lampa.Storage.get(PLUGIN + '_device', '') + '';
        if (!/^[a-z0-9]{16,40}$/.test(id)) {
            id = '';
            while (id.length < 24) id += Math.random().toString(36).slice(2);
            id = id.slice(0, 24);
            Lampa.Storage.set(PLUGIN + '_device', id);
        }
        return id;
    }

    function myVotes() {
        var v = Lampa.Storage.get(PLUGIN + '_votes', '{}');
        if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = {}; } }
        return v || {};
    }

    function loadRatings(done) {
        if (Date.now() - ratingsTime < 60000) return done && done();
        rateRequest('GET', '/ratings', null, function (data) {
            ratings = data.ratings || {};
            ratingsTime = Date.now();
            paintRatings();
            if (done) done();
        }, function () { if (done) done(); });
    }

    function scoreText(n) { return n.toFixed(1).replace('.', ','); }

    function rateHtml(id) {
        var r = ratings[id];
        return r && r.count ? face(r.avg) + scoreText(r.avg) : '';
    }

    function scoreHtml(id) {
        var r = ratings[id], mine = myVotes()[id];
        var own = mine ? 'Ваша оцінка: ' + mine : '';
        if (!r || !r.count) return '<div class="ss-score__text">' + (own || 'Оцінок ще немає') + '</div>';
        return '<div class="ss-score__face">' + face(r.avg) + '</div><div class="ss-score__num">' + scoreText(r.avg) + '</div>' +
            '<div class="ss-score__text">' + plural(r.count, 'оцінка глядачів', 'оцінки глядачів', 'оцінок глядачів') + (own ? '<br>' + own : '') + '</div>';
    }

    /* Оновити всі видимі оцінки */
    function paintRatings() {
        $('[data-ss-rate]').each(function () { $(this).html(rateHtml(this.getAttribute('data-ss-rate'))); });
        $('[data-ss-score]').each(function () { $(this).html(scoreHtml(this.getAttribute('data-ss-score'))); });
        var votes = myVotes();
        $('[data-ss-vote]').each(function () { $(this).text(votes[this.getAttribute('data-ss-vote')] ? 'Змінити оцінку' : 'Оцінити коміка'); });
    }

    /* Порядок за оцінкою: коміки з кількома голосами не обганяють тих, у кого їх багато */
    function rateWeight(id) {
        var r = ratings[id];
        return r && r.count ? (r.avg * r.count + 3.5 * 5) / (r.count + 5) : 0;
    }

    function still() {
        return $('body').hasClass('no--animation') || !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
    }

    /* Вікно поверх сторінки з власним керуванням з пульта */
    function openModal(id, html) {
        var from = Lampa.Controller.enabled().name;
        var el = $('<div class="ss-modal"><div class="ss-modal__box">' + html + '</div></div>');
        var m = { el: el, last: null, closed: false };
        m.find = function (s) { return el.find(s); };
        m.close = function () {
            if (m.closed) return;
            m.closed = true;
            el.remove();
            Lampa.Controller.toggle(from);
        };
        m.focus = function (target) {
            if (m.closed) return;
            m.last = target || m.last;
            Lampa.Controller.collectionSet(el);
            Lampa.Controller.collectionFocus(m.last && $.contains(el[0], m.last) ? m.last : false, el);
        };
        function go(dir) {
            return function () {
                if (Navigator.canmove(dir)) return Navigator.move(dir);
                /* Під крайнім обличчям порожньо: перейти до кнопок і назад */
                var inFoot = $(m.last).closest('.ss-modal__foot').length;
                if (dir === 'down' && !inFoot) m.focus(m.find('.ss-modal__foot .selector')[0]);
                if (dir === 'up' && inFoot && m.find('.ss-pick').length) m.focus(m.find('.ss-pick--on')[0] || m.find('.ss-pick')[2]);
            };
        }
        el.on('click', function (e) { if (e.target === el[0]) m.close(); });
        $('body').append(el);
        Lampa.Controller.add(PLUGIN + id, { toggle: function () { m.focus(); }, left: go('left'), right: go('right'), up: go('up'), down: go('down'), back: m.close });
        Lampa.Controller.toggle(PLUGIN + id);
        return m;
    }

    /* «ХА» розлітаються з центру вікна: що смішніше, то більше */
    function throwLaughs(box, count) {
        if (still() || !box[0].animate) return;
        for (var i = 0; i < count; i++) {
            var a = i * 2.4 + Math.random() * .5, r = 15 + Math.random() * 11, turn = Math.round(Math.random() * 70 - 35);
            var ha = $('<div class="ss-ha">ХА</div>').css('font-size', (1.6 + Math.random() * 2).toFixed(1) + 'em');
            box.append(ha);
            var end = 'translate(' + (Math.cos(a) * r * 14).toFixed(0) + 'px,' + (Math.sin(a) * r * 9).toFixed(0) + 'px) rotate(' + turn + 'deg)';
            ha[0].animate([{ opacity: 0, transform: 'scale(.5)', easing: EASE }, { opacity: 1, transform: end, offset: .45 }, { opacity: 1, transform: end, offset: .75 }, { opacity: 0, transform: end + ' scale(1.1)' }], { duration: 900, delay: i * 20 });
        }
    }

    function openRate(comic) {
        var mine = myVotes()[comic.id] || 0, busy = false, opened = false;
        var m = openModal('_rate', '<div class="ss-modal__title">' + esc(comic.name) + '</div><div class="ss-modal__sub">Сміхометр</div><div class="ss-faces"></div><div class="ss-modal__word"></div><div class="ss-modal__foot"></div>');

        function say(text, small) { m.find('.ss-modal__word').toggleClass('ss-modal__word--small', !!small).text(text); }

        function paint(n) {
            m.find('.ss-pick').each(function (i) { $(this).toggleClass('ss-pick--on', i + 1 === n); });
            say(RATE_WORDS[n]);
        }

        function send(score) {
            if (busy) return;
            busy = true;
            paint(score);
            rateRequest('POST', '/rate', { comic: comic.id, device: deviceId(), score: score }, function (r) {
                var votes = myVotes();
                if (score) votes[comic.id] = score; else delete votes[comic.id];
                Lampa.Storage.set(PLUGIN + '_votes', votes);
                ratings[comic.id] = r;
                paintRatings();
                say(score ? 'Оцінку враховано' : 'Оцінку прибрано');
                if (score > 2) throwLaughs(m.find('.ss-modal__box'), [5, 10, 18][score - 3]);
                setTimeout(m.close, score > 2 && !still() ? 1350 : 900);
            }, function (code) {
                busy = false;
                paint(mine);
                say(code === 429 ? 'Забагато оцінок поспіль. Зачекайте хвилину' : 'Не вдалося надіслати. Перевірте інтернет і спробуйте ще раз', true);
            });
        }

        for (var n = 1; n <= 5; n++) (function (n) {
            m.find('.ss-faces').append($('<div class="ss-pick selector" aria-label="' + RATE_WORDS[n] + '">' + face(n) + '</div>')
                .on('hover:focus hover:hover', function () { m.last = this; if (!busy && opened) paint(n); })
                .on('hover:enter', function () { send(n); }));
        })(n);

        var foot = m.find('.ss-modal__foot');
        if (mine) foot.append(button('Прибрати оцінку', '', function () { send(0); }));
        foot.append(button('Закрити', '', m.close));
        foot.find('.selector').on('hover:focus', function () { m.last = this; if (!busy) paint(mine); });

        opened = Lampa.Storage.field('navigation_type') !== 'touch';
        m.focus(m.find('.ss-pick')[(mine || 3) - 1]);
        opened = true;
        if (Lampa.Storage.field('navigation_type') === 'touch') paint(mine); // на дотик нічого не підказуємо
    }

    /* «Підтримати автора»: QR-код monobank; на телефоні ще й кнопка, бо власний екран не відскануєш */
    var SUPPORT_URL = 'https://send.monobank.ua/7svuxTzQsS';

    function openSupport() {
        var touch = Lampa.Storage.field('navigation_type') === 'touch' || Lampa.Platform.screen('mobile');
        var m = openModal('_support', '<div class="ss-modal__title">Підтримати автора</div><div class="ss-modal__sub">' +
            (touch ? 'Подобається плагін? Можна віддячити через monobank' : 'Подобається плагін? Наведіть камеру телефона на код') +
            '</div><div class="ss-qr"></div><div class="ss-link">' + SUPPORT_URL.replace('https://', '') + '</div><div class="ss-modal__foot"></div>');
        var qr = m.find('.ss-qr');
        qr.append($('<img alt="QR-код monobank">').on('error', function () { qr.remove(); }).attr('src', BASE + 'support.png'));
        if (touch) m.find('.ss-modal__foot').append(button('Відкрити monobank', '', function () {
            if (Lampa.Platform.is('android') && Lampa.Android && Lampa.Android.openBrowser) Lampa.Android.openBrowser(SUPPORT_URL);
            else window.open(SUPPORT_URL, '_blank');
        }).addClass('ss-btn--main'));
        m.find('.ss-modal__foot').append(button('Закрити', '', m.close));
        m.find('.ss-btn').on('hover:focus', function () { m.last = this; });
        m.focus(m.find('.ss-btn')[0]);
    }

    /* Чого барабан не пропонує: випуски пам'яті, збори, трагічні новини */
    var SAD = /пам.?ят|памят|загин|загиб|помер|умер|жалоб|скорбот|похорон|траг[іе]д|некролог/i;

    /* «Розсміши мене»: барабан коміків зупиняється на випадковому відео */
    function openLaugh(people) {
        var m = openModal('_laugh', '<div class="ss-modal__title">Розсміши мене</div><div class="ss-drum"><img alt=""></div><div class="ss-modal__word"></div><div class="ss-modal__foot"></div>');
        var net = new Lampa.Reguest(), run = 0, prev = null;

        function photo(c) { return tmdbImg(people[c.tmdb]) || logo(c.channel); }

        var pool = COMICS.map(function (c) {
            var ids = c.channel ? ['UU' + c.channel.slice(2)] : [];
            c.shows.map(resolveItem).forEach(function (r) { if (r) ids = ids.concat(itemPlaylists(r.it)); });
            return { c: c, ids: ids, img: photo(c) };
        }).filter(function (x) { return x.ids.length && x.img; });

        function any(list) { return list[Math.floor(Math.random() * list.length)]; }
        function foot(buttons) {
            m.find('.ss-modal__foot').empty().append(buttons);
            buttons.forEach(function (b) { b.on('hover:focus', function () { m.last = b[0]; }); });
            m.focus(buttons[0][0]);
        }
        function say(text, small) { m.find('.ss-modal__word').toggleClass('ss-modal__word--small', !!small).text(text); }

        function find(tries, id, done) {
            var x = any(pool);
            if (x.c === prev && pool.length > 1) return find(tries, id, done);
            fetchPlaylist(net, any(x.ids), '', 50, function (videos) {
                videos = videos.filter(function (v) { return !SAD.test(v.title); });
                if (videos.length) return done({ x: x, videos: videos, i: Math.floor(Math.random() * videos.length) });
                if (tries > 1) find(tries - 1, id, done); else done(null);
            }, function () { if (tries > 1) find(tries - 1, id, done); else done(null); });
        }

        function spin() {
            var id = ++run, steps = still() ? [] : [70, 70, 75, 80, 90, 100, 120, 150, 190, 240, 300], k = 0, stopped = false, got;
            var img = m.find('.ss-drum').removeClass('ss-drum--win').find('img');
            say('Шукаю, хто насмішить');
            foot([button('Закрити', '', m.close)]);

            function alive() { return !m.closed && id === run; }
            function finish() {
                if (!alive() || !stopped || got === undefined) return;
                if (!got) {
                    say('Відео не знайшлося. Перевірте інтернет і спробуйте ще раз', true);
                    return foot([button('Крутити ще', '', spin), button('Закрити', '', m.close)]);
                }
                prev = got.x.c;
                img.attr('src', got.x.img);
                m.find('.ss-drum').addClass('ss-drum--win');
                say(got.x.c.name);
                m.find('.ss-modal__word').append($('<div class="ss-modal__sub"></div>').text(got.videos[got.i].title));
                foot([
                    button('Дивитися', ICONS.open, function () { m.close(); playVideo(got.videos, got.i); }).addClass('ss-btn--main'),
                    button('Крутити ще', '', spin),
                    button('Закрити', '', m.close)
                ]);
            }
            (function tick() {
                if (!alive()) return;
                img.attr('src', pool[(k * 7 + id) % pool.length].img);
                if (k >= steps.length) {
                    if (got === undefined && !still()) return setTimeout(tick, 300, k++); // відео ще вантажиться
                    stopped = true;
                    return finish();
                }
                setTimeout(tick, steps[k++]);
            })();
            find(3, id, function (res) { got = res; finish(); });
        }
        if (pool.length) spin(); else m.close();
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
        if (!metaMem) metaMem = cacheGet('meta3', CACHE_META) || {};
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
                        img: (th.standard || th.high || th.medium || th['default'] || {}).url || '',
                        count: p.contentDetails.itemCount || 0,
                        channel: p.snippet.channelId || '',
                        channelTitle: decode(p.snippet.channelTitle || '')
                    };
                });
                chunk.forEach(function (id) { if (!metaMem[id]) metaMem[id] = { img: '', count: 0 }; });
                if (--left === 0) { cacheSet('meta3', metaMem); done(metaMem); }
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
        if (!logoMem) logoMem = cacheGet('logos2', CACHE_META * 7) || {};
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
                logoMem[c.id] = (th.high || th.medium || th['default'] || {}).url || '';
            });
            chunk.forEach(function (id) { if (!logoMem[id]) logoMem[id] = ''; });
            cacheSet('logos2', logoMem);
            if (need.length > 50) loadLogos(meta, done);
            else done();
        }, function () { done(); });
    }

    function loadAll(ids, done) {
        loadMeta(ids, function (meta) { loadLogos(meta, function () { done(meta); }); });
    }

    function parseVideos(json) {
        return (json.items || []).map(function (v) {
            var s = v.snippet || {};
            var th = s.thumbnails || {};
            return {
                id: s.resourceId && s.resourceId.videoId,
                title: decode(s.title || ''),
                ts: s.publishedAt || '',
                date: (s.publishedAt || '').slice(0, 10).split('-').reverse().join('.'),
                img: (th.standard || th.high || th.medium || {}).url || ''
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

    function picture(src, cls, onError) {
        var img = $('<img loading="lazy" alt="">');
        if (cls) img.addClass(cls);
        /* Сервер аватарок YouTube інколи обриває запит: дві повторні спроби */
        var tries = /ggpht|googleusercontent/.test(src) ? 2 : 0;
        img.on('error', function () {
            if (tries-- > 0) return void setTimeout(function () { img.attr('src', src + '?' + tries); }, 900);
            img.remove();
            if (onError) onError();
        });
        /* Замість відсутньої обкладинки YouTube віддає сіру заглушку 120x90 */
        img.on('load', function () {
            img.parent().addClass('ss-lit');
            if (this.naturalWidth !== 120 || !/ytimg\.com/.test(this.src)) return;
            if (/hqdefault|no_thumbnail/.test(this.src)) img.trigger('error');
            else this.src = this.src.replace(/\/[a-z0-9]+\.jpg.*$/, '/hqdefault.jpg');
        });
        img.attr('src', src);
        return img;
    }

    function button(title, icon, onEnter) {
        return $('<div class="ss-btn selector">' + (icon || '') + '<span>' + esc(title) + '</span></div>').on('hover:enter', onEnter);
    }

    function wideCard(opt) {
        var el = $('<div class="ss-card selector"><div class="ss-card__img"></div>' +
            '<div class="ss-card__foot"><div class="ss-card__text"><div class="ss-card__title"></div><div class="ss-card__meta"></div></div></div></div>');
        el.find('.ss-card__title').text(opt.title);
        el.find('.ss-card__meta').text(opt.meta || '');
        var box = el.find('.ss-card__img');
        var noimg = function () { box.append('<div class="ss-card__noimg">' + esc(opt.title) + '</div>'); };
        if (opt.img) box.append(picture(opt.img, '', noimg));
        else noimg();
        if (opt.logo) el.find('.ss-card__foot').prepend(picture(opt.logo, 'ss-card__logo'));
        if (opt.badge) box.append('<div class="ss-card__badge">' + esc(opt.badge) + '</div>');
        if (opt.onEnter) el.on('hover:enter', opt.onEnter);
        return el;
    }

    function openCard(card, method) {
        Lampa.Activity.push({ url: '', component: 'full', id: card.id, method: method, card: card, source: 'tmdb', studio_shows: true });
    }

    function posterCard(card, method, fallbackTitle) {
        var year = card ? ((card.release_date || card.first_air_date || '') + '').slice(0, 4) : '';
        return wideCard({
            title: card ? (card.title || card.name) : fallbackTitle,
            meta: year,
            badge: card && card.vote_average ? scoreText(parseFloat(card.vote_average)) : '',
            img: card ? tmdbImg(card.poster_path) : '',
            onEnter: function () { if (card) openCard(card, method); }
        }).addClass('ss-card--poster');
    }

    /* Картка серіалу / шоу (плейлист або сезони) */
    function seriesCard(it, studio, meta) {
        studio = studio || YT_STUDIO;
        var ids = itemPlaylists(it);
        var first = meta[ids[0]] || {};
        var total = 0;
        ids.forEach(function (id) { total += (meta[id] && meta[id].count) || 0; });
        return wideCard({
            title: it.t,
            meta: first.channelTitle || studio.name,
            img: first.img,
            logo: logo(first.channel),
            badge: it.s ? plural(it.s.length, 'сезон', 'сезони', 'сезонів') : (total ? total + ' відео' : ''),
            onEnter: function () { openItem(it, studio); }
        }).on('hover:long', function () { if (it.tv) openYoutube(it, studio); });
    }

    function videoCard(videos, i, opt) {
        var v = videos[i];
        return wideCard({ title: v.title, meta: opt.meta || v.date, img: v.img, logo: opt.logo, badge: opt.badge, onEnter: function () { playVideo(videos, i); } });
    }

    function badgeEl(st) {
        var el = $('<div class="ss-badge"></div>').text(st.short || st.name.charAt(0));
        var src = logo(studioChannel(st));
        if (src) el.append(picture(src));
        return el;
    }

    function studioCard(st) {
        return $('<div class="ss-studio selector"><div><div class="ss-studio__name">' + esc(st.name) + '</div><div class="ss-studio__tag">' + esc(st.tagline) + '</div></div></div>')
            .prepend(badgeEl(st))
            .on('hover:enter', function () {
                Lampa.Activity.push({ url: '', title: st.name, component: PLUGIN + '_studio', studio: st.id, page: 1 });
            });
    }

    function initials(name) {
        return name.split(' ').map(function (w) { return w.charAt(0); }).join('');
    }

    function comicCard(comic, people) {
        var el = $('<div class="ss-comic selector"><div class="ss-comic__photo"><span>' + esc(initials(comic.name)) + '</span></div>' +
            '<div class="ss-comic__info"><div class="ss-comic__name">' + esc(comic.name) + '</div><div class="ss-comic__role">' + esc(comic.role) + '</div></div>' +
            '<div class="ss-rate" data-ss-rate="' + comic.id + '">' + rateHtml(comic.id) + '</div></div>');
        var src = tmdbImg(people[comic.tmdb]) || logo(comic.channel);
        if (src) el.find('.ss-comic__photo').append(picture(src).css('object-position', comic.crop || ''));
        return el.on('hover:enter', function () { openComic(comic); }).on('hover:long', function () { openRate(comic); });
    }

    function openComic(comic) {
        Lampa.Activity.push({ url: '', title: comic.name, component: PLUGIN + '_comic', comic: comic.name, page: 1 });
    }

    /* Афіша: на головній гортається (комік дня і ще двоє), на сторінці коміка — заголовок.
     * hero.comic — кого показано зараз */
    function comicHero(list, people, label) {
        var el = $('<div class="ss-hero"><div class="ss-hero__set"></div><div class="ss-hero__stage"></div><div class="ss-hero__edge"></div><div class="ss-hero__body">' +
            (label ? '<div class="ss-hero__label"><svg viewBox="0 0 26 20"><path d="M3 18L1 4l7 5 5-8 5 8 7-5-2 14Z"/></svg>' + esc(label) + '</div>' : '') +
            '<div class="ss-hero__name"></div><div class="ss-hero__info"><div class="ss-hero__role"></div><div class="ss-score"></div></div><div class="ss-actions"></div></div></div>');
        var pos = 0;

        el.show = function (i) {
            pos = (i + list.length) % list.length;
            var c = el.comic = list[pos], src = tmdbImg(people[c.tmdb], 'w500') || logo(c.channel), space = c.name.indexOf(' ');
            var stage = $('<div class="ss-hero__stage"><div class="ss-hero__ghost"></div><div class="ss-hero__photo"></div>' + DOODLES + '</div>');
            var box = stage.find('.ss-hero__photo').toggleClass('ss-hero__photo--dark', !!c.dark);
            var letters = function () { box.append('<div class="ss-hero__initials">' + esc(initials(c.name)) + '</div>'); };
            if (src) { box.append(picture(src, '', letters)); stage.find('.ss-hero__ghost').append(picture(src)); if (c.crop) stage.find('img').css('object-position', c.crop); }
            else letters();
            el.find('.ss-hero__stage').replaceWith(stage);
            el.find('.ss-hero__name').html(esc(c.name.slice(0, space)) + '<b>' + esc(c.name.slice(space + 1)) + '</b>');
            el.find('.ss-hero__role').text(c.role);
            el.find('.ss-score').attr('data-ss-score', c.id).html(scoreHtml(c.id));
            el.find('[data-ss-vote]').attr('data-ss-vote', c.id).text(myVotes()[c.id] ? 'Змінити оцінку' : 'Оцінити коміка');
            el.find('.ss-dots i').each(function (n) { $(this).toggleClass('ss-dots__on', n === pos); });
        };
        el.actions = function (buttons) { el.find('.ss-actions').append(buttons); };
        el.show(0);

        if (list.length > 1) {
            el.append('<div class="ss-dots">' + list.map(function (c, n) { return '<i' + (n ? '' : ' class="ss-dots__on"') + '></i>'; }).join('') + '</div>');
            el.append($('<div class="ss-next selector" aria-label="Наступний комік">' + ICONS.next + '</div>').on('hover:enter', function () { el.show(pos + 1); }));
        }
        return el;
    }

    /* Виступи коміка: власний канал або перше шоу з його сторінки */
    function openActs(comic) {
        if (comic.channel) return openChannel(comic.channel, comic.name);
        var r = resolveItem(comic.shows[0]);
        if (r) openYoutube(r.it, r.st || YT_STUDIO); else openComic(comic);
    }

    function rateButton(comic, main, hero) {
        var b = button('Оцінити коміка', face(5), function () { openRate(hero ? hero.comic : comic); });
        b.find('span').attr('data-ss-vote', comic.id).text(myVotes()[comic.id] ? 'Змінити оцінку' : 'Оцінити коміка');
        return main ? b.addClass('ss-btn--main') : b;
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
    var YT_STUDIO = { id: '', name: 'YouTube', short: 'YT', tagline: '', collections: [] };

    /* Кнопка YouTube на картці Lampa: серіали з каталогу — одразу до серій,
     * інші картки, відкриті з плагіна, — пошук по YouTube */
    function addCardButton(e) {
        if (e.type !== 'complite' || !e.data || !e.data.movie || !e.object) return;
        var movie = e.data.movie, isTv = e.object.method === 'tv' || !!movie.first_air_date, found = [];
        if (isTv) STUDIOS.forEach(function (st) {
            st.collections.forEach(function (c) { c.items.forEach(function (it) { if (it.tv === movie.id) found.push({ title: it.t + ', ' + st.name, it: it, st: st }); }); });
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

    /* ------------------------- базова сторінка ------------------------- */

    /* Поки відкрито сторінку плагіна, шапка й нижня панель Lampa — у кольорах сцени */
    function markOpen() {
        setTimeout(function () {
            var a = Lampa.Activity.active();
            $('body').toggleClass('ss-open', !!a && (a.component + '').indexOf(PLUGIN) === 0);
        }, 0);
    }

    /* Дві зони керування: вкладки (якщо є) та вміст. Кожна тримає свій фокус. */
    function basePage(self) {
        var scroll = new Lampa.Scroll({ over: true, step: 300, end_ratio: 2 });
        var html = $('<div class="ss-root"></div>');
        var page = $('<div class="ss-page"></div>');
        var rows = [];
        self.last = null;
        self.zone = 'body';
        self.tabs = null;
        self.scroll = scroll;
        self.page = page;
        self.html = html;

        self.mount = function () {
            self.activity.loader(true);
            if (self.tabs) html.append(self.tabs);
            if (self.tabs) scroll.minus(self.tabs); else scroll.minus();
            html.append(scroll.render());
            scroll.append(page);
            return html;
        };

        self.ready = function () {
            if (self.dead) return;
            self.activity.loader(false);
            self.zone = 'body';
            self.activity.toggle();
        };

        /* Елемент, до якого можна дійти пультом; target — що саме прокрутити у видиму зону */
        self.bind = function (el, target) {
            return el.on('hover:focus', function () {
                self.last = el[0];
                self.zone = 'body';
                scroll.update(target || el, true);
            });
        };

        self.line = function (parent, title, src) {
            var line = $('<div class="ss-line"><div class="ss-line__head"><div class="ss-line__title">' + esc(title) + '</div></div></div>');
            if (src) line.find('.ss-line__head').prepend(picture(src, 'ss-line__logo'));
            var rs = new Lampa.Scroll({ horizontal: true, step: 300 });
            rows.push(rs);
            line.append(rs.render());
            parent.append(line);
            var bind = function (card) {
                return card.on('hover:focus', function () {
                    self.last = card[0];
                    self.zone = 'body';
                    rs.update(card, true);
                    scroll.update(line, true);
                });
            };
            return {
                el: line,
                add: function (card) { rs.append(bind(card)); },
                replace: function (old, card) { old.replaceWith(bind(card)); }
            };
        };

        self.focusZone = function (zone) {
            if (zone === 'tabs' && !self.tabs) zone = 'body';
            if (zone === 'body' && !page.find('.selector').length && self.tabs) zone = 'tabs';
            self.zone = zone;
            var box = zone === 'tabs' ? self.tabs : scroll.render();
            var target = zone === 'tabs' ? self.tabs.find('.ss-tab--on')[0] : self.last;
            Lampa.Controller.collectionSet(box);
            Lampa.Controller.collectionFocus(target || false, box);
        };

        /* Стрілка афіші стоїть вище за кнопки, тож звичайний рух пульта її не знаходить */
        function focusIn(selector) {
            var el = page.find(selector)[0];
            if (el) Lampa.Controller.collectionFocus(el, scroll.render());
        }

        /* Коли прямо над чи під елементом порожньо: перейти до сусіднього ряду */
        self.jump = function (dir) {
            var blocks = page.find('.ss-hero,.ss-line,.ss-tools,.ss-grid').filter(function () { return $(this).is(':visible') && $(this).find('.selector').length; });
            var i = blocks.index($(self.last).closest('.ss-hero,.ss-line,.ss-tools,.ss-grid'));
            var next = i < 0 ? null : blocks[i + dir];
            if (!next || i + dir < 0) return false;
            Lampa.Controller.collectionFocus($(next).find('.selector')[0], scroll.render());
            return true;
        };

        /* Після зміни вмісту: оновити список елементів, не гублячи фокус */
        self.refresh = function () {
            if (self.dead) return;
            var a = Lampa.Activity.active();
            if (a && a.activity === self.activity && Lampa.Controller.enabled().name === 'content') self.focusZone(self.zone);
        };

        self.start = function () {
            Lampa.Controller.add('content', {
                toggle: function () { self.focusZone(self.zone); },
                left: function () {
                    if (self.zone === 'body' && $(self.last).hasClass('ss-next')) focusIn('.ss-hero .ss-btn:last');
                    else if (Navigator.canmove('left')) Navigator.move('left');
                    else Lampa.Controller.toggle('menu');
                },
                right: function () { if (Navigator.canmove('right')) Navigator.move('right'); else if (self.zone === 'body' && $(self.last).closest('.ss-hero').length) focusIn('.ss-hero .ss-next'); },
                up: function () {
                    if (Navigator.canmove('up')) Navigator.move('up');
                    else if (self.zone === 'body' && self.jump(-1)) return;
                    else if (self.zone === 'body' && self.tabs) self.focusZone('tabs');
                    else Lampa.Controller.toggle('head');
                },
                down: function () {
                    if (self.zone === 'tabs') self.focusZone('body');
                    else if (Navigator.canmove('down')) Navigator.move('down');
                    else self.jump(1);
                },
                back: function () { Lampa.Activity.backward(); }
            });
            Lampa.Controller.toggle('content');
            markOpen();
            paintRatings();
        };
        self.pause = markOpen;
        self.stop = self.pause;
        self.render = function () { return html; };
        self.destroy = function () {
            self.dead = true;
            self.pause();
            if (self.net) self.net.clear();
            rows.forEach(function (r) { r.destroy(); });
            scroll.destroy();
            html.remove();
        };
    }

    /* Ряд карток підбірки: плейлисти, серіали та фільми з каталогу */
    function fillLine(self, line, list, meta, cls) {
        list.forEach(function (x) {
            if (!x.it.q) {
                var card = seriesCard(x.it, x.st, meta).addClass(cls || '');
                if (cls) card.find('.ss-card__title').text(x.it.t.split(' — ')[0]); // на обкладинці — коротка назва
                return line.add(card);
            }
            var ph = posterCard(null, x.it.m, x.it.t);
            line.add(ph);
            tmdbSearch(x.it, function (card) {
                if (!card || self.dead) return;
                line.replace(ph, posterCard(card, x.it.m));
                self.refresh();
            });
        });
    }

    /* Усі елементи каталогу певного виду */
    function pick(test) {
        var out = [];
        STUDIOS.forEach(function (st) {
            st.collections.forEach(function (col) {
                col.items.forEach(function (it) { if (test(it, col, st)) out.push({ it: it, st: st, col: col }); });
            });
        });
        return out;
    }

    function genreOf(x) { return x.it.g || x.col.genre || 'comedy'; }

    /* Нові відео студії */
    function loadNews(st, done) {
        var c = cacheGet('new3_' + st.id, CACHE_NEW);
        if (c) return done(c);
        fetchPlaylist(new Lampa.Reguest(), st.news, '', 50, function (v) {
            v = v.slice(0, 15);
            cacheSet('new3_' + st.id, v);
            done(v);
        }, function () { done([]); });
    }

    /* Фільми студії з каталогу TMDB */
    function companyLine(self, parent, st, t, skip) {
        var line = self.line(parent, 'Фільми: ' + st.name, logo(studioChannel(st)));
        line.el.hide();
        companyIds(t.company, function (ids) {
            if (!ids || self.dead) return line.el.remove();
            new Lampa.Reguest().silent(tmdbUrl(companyDiscoverUrl(ids, t)), function (json) {
                var list = (json.results || []).filter(function (c) { return c.poster_path && !(skip && skip.indexOf(c.title || c.name) > -1); });
                if (!list.length || self.dead) return line.el.remove();
                list.forEach(function (card) { line.add(posterCard(card, t.method)); });
                line.el.show();
                self.refresh();
            }, function () { line.el.remove(); });
        });
    }

    /* ======================= ГОЛОВНА: ВКЛАДКИ ======================= */

    var TABS = [['home', 'Головна'], ['shows', 'Шоу'], ['comics', 'Коміки'], ['series', 'Серіали'], ['movies', 'Фільми'], ['cartoons', 'Мультфільми'], ['studios', 'Студії']];

    function MainPage(object) {
        var self = this, panes = {}, meta = {}, people = {};
        basePage(self);
        self.tabs = $('<div class="ss-tabs"></div>');

        function addTab(title, icon, onEnter) {
            var el = $('<div class="ss-tab selector" aria-label="' + title + '">' + icon + '<span>' + title + '</span></div>');
            el.on('hover:focus', function () {
                self.zone = 'tabs';
                var row = self.tabs[0]; // на вузькому екрані показати вкладку цілком
                row.scrollLeft = el[0].offsetLeft - (row.clientWidth - el[0].offsetWidth) / 2;
            }).on('hover:enter', onEnter);
            self.tabs.append(el);
            return el;
        }
        addTab('Пошук', ICONS.find, askSearch);
        TABS.forEach(function (t) { addTab(t[1], ICONS[t[0]], function () { self.open(t[0]); self.focusZone('body'); }).attr('data-tab', t[0]); });
        addTab('Розсміши мене', ICONS.laugh, function () { openLaugh(people); });
        addTab('Підтримати автора', ICONS.heart, openSupport).addClass('ss-tab--heart');
        addTab('Налаштування', ICONS.gear, function () { Lampa.Controller.toggle('settings'); Lampa.Settings.create(PLUGIN, { onBack: function () { Lampa.Controller.toggle('content'); } }); });

        this.create = function () {
            var html = self.mount(), ids = [];
            pick(function () { return true; }).forEach(function (x) { ids = ids.concat(itemPlaylists(x.it)); });
            loadAll(ids, function (m) {
                meta = m;
                loadLogos(comicChannels(), function () {
                    loadPeople(function (p) {
                        if (self.dead) return;
                        people = p;
                        self.open(object.tab || 'home');
                        self.ready();
                        loadRatings();
                    });
                });
            });
            return html;
        };

        this.open = function (id) {
            var old = panes[self.tab];
            if (old) { old.last = self.last; old.el.detach(); }
            self.tab = object.tab = id; // повернення назад відкриє ту саму вкладку
            self.tabs.find('.ss-tab').each(function () { $(this).toggleClass('ss-tab--on', this.getAttribute('data-tab') === id); });
            var isNew = !panes[id];
            if (isNew) panes[id] = { el: $('<div class="ss-pane"></div>'), last: null };
            self.last = panes[id].last;
            self.page.append(panes[id].el);
            if (isNew) BUILD[id](panes[id].el);
            self.scroll.reset();
            if (self.last) self.scroll.immediate($(self.last), true);
        };

        var BUILD = {
            home: function (pane) {
                /* Щодня інший комік; до афіші — ще двоє наступних */
                var pool = COMICS.filter(function (c) { return (people[c.tmdb] || logo(c.channel)) && (c.channel || c.shows.length); });
                var day = Math.max(0, Math.floor(Date.now() / 86400000) - 20810), stars = [0, 1, 2].map(function (n) { return pool[(day + n) % pool.length]; }).filter(Boolean);
                var hero = comicHero(stars.length ? stars : [COMICS[0]], people, 'Комік дня');
                hero.actions([
                    button('Дивитися виступи', ICONS.open, function () { openActs(hero.comic); }).addClass('ss-btn--main'),
                    button('Про коміка', ICONS.info, function () { openComic(hero.comic); }),
                    rateButton(hero.comic, false, hero)
                ]);
                hero.find('.selector').each(function () { self.bind($(this), hero); });
                pane.append(hero);

                fillLine(self, self.line(pane, 'Популярні шоу'), TOP_SHOWS.map(resolveItem).filter(Boolean), meta, 'ss-card--show');

                var comics = self.line(pane, 'Коміки та стендапери');
                COMICS.slice(0, 16).forEach(function (c) { comics.add(comicCard(c, people)); });
                comics.add($('<div class="ss-comic ss-comic--all selector"><div class="ss-comic__photo">' + ICONS.studios + 'Усі коміки</div></div>')
                    .on('hover:enter', function () { self.open('comics'); self.focusZone('body'); }));

                var news = self.line(pane, 'Нові випуски');

                var series = pick(function (it, col) { return col.kind === 'series'; });
                fillLine(self, self.line(pane, 'Комедійні серіали'), series.filter(function (x) { return genreOf(x) === 'comedy'; }).slice(0, 16), meta);

                news.el.hide();
                var from = ['kvartal', 'diesel', 'mama', 'standup'].map(findStudio), left = from.length, all = [];
                from.forEach(function (st) {
                    loadNews(st, function (v) {
                        v.forEach(function (x) { all.push({ v: x, st: st }); });
                        if (--left || self.dead) return;
                        if (!all.length) return news.el.remove();
                        all.sort(function (a, b) { return (b.v.ts || '') < (a.v.ts || '') ? -1 : 1; });
                        all = all.slice(0, 20);
                        var videos = all.map(function (x) { return x.v; });
                        all.forEach(function (x, i) { news.add(videoCard(videos, i, { badge: x.v.duration ? clock(x.v.duration) : '' }).addClass('ss-card--row')); });
                        news.el.show();
                        self.refresh();
                    });
                });
            },

            comics: function (pane) {
                var tools = $('<div class="ss-tools"></div>'), grid = $('<div class="ss-grid"></div>');
                var cards = COMICS.map(function (c) { return { c: c, el: self.bind(comicCard(c, people)) }; });
                var modes = [
                    ['За популярністю', function () { return cards; }],
                    ['За оцінкою глядачів', function () {
                        return cards.map(function (x, i) { return { x: x, i: i, w: rateWeight(x.c.id) }; })
                            .sort(function (a, b) { return b.w - a.w || a.i - b.i; }).map(function (y) { return y.x; });
                    }]
                ].map(function (m) {
                    var b = button(m[0], '', function () {
                        loadRatings(function () {
                            modes.forEach(function (o) { o.toggleClass('ss-btn--on', o === b); });
                            m[1]().forEach(function (x) { grid.append(x.el); });
                            self.refresh();
                        });
                    });
                    tools.append(self.bind(b, tools));
                    return b;
                });
                modes[0].addClass('ss-btn--on');
                cards.forEach(function (x) { grid.append(x.el); });
                pane.append(tools).append(grid);
            },

            shows: function (pane) {
                STUDIOS.forEach(function (st) {
                    var list = pick(function (it, col, s) { return s === st && col.kind === 'show'; });
                    if (list.length) fillLine(self, self.line(pane, st.name, logo(studioChannel(st))), list, meta);
                });
            },

            series: function (pane) {
                var tools = $('<div class="ss-tools"></div>'), grid = $('<div class="ss-grid"></div>');
                var all = pick(function (it, col) { return col.kind === 'series'; });
                var chips = [['comedy', 'Комедії'], ['drama', 'Драми та мелодрами'], ['detective', 'Детективи'], ['world', 'Світові хіти']].map(function (g) {
                    var b = button(g[1], '', function () { show(g[0]); self.refresh(); });
                    b.genre = g[0];
                    tools.append(self.bind(b, tools));
                    return b;
                });
                function show(genre) {
                    chips.forEach(function (b) { b.toggleClass('ss-btn--on', b.genre === genre); });
                    grid.empty();
                    var add = function (card) { grid.append(self.bind(card)); return card; };
                    all.filter(function (x) { return genreOf(x) === genre; }).forEach(function (x) {
                        if (!x.it.q) return add(seriesCard(x.it, x.st, meta));
                        var ph = add(posterCard(null, x.it.m, x.it.t).addClass('ss-card--catalog'));
                        tmdbSearch(x.it, function (card) {
                            if (!card || self.dead || !$.contains(grid[0], ph[0])) return;
                            ph.replaceWith(self.bind(posterCard(card, x.it.m)));
                            self.refresh();
                        });
                    });
                }
                pane.append(tools).append(grid);
                show('comedy');
            },

            movies: function (pane) {
                fillLine(self, self.line(pane, 'Повнометражні на YouTube'), pick(function (it, col) { return col.kind === 'movie' && !it.q; }), meta);
                var kv = pick(function (it, col, st) { return col.kind === 'movie' && it.q; });
                fillLine(self, self.line(pane, 'Кінокомедії Кварталу 95'), kv, meta);
                STUDIOS.forEach(function (st) {
                    st.collections.forEach(function (col) { if (col.tmdb && col.kind === 'movie') companyLine(self, pane, st, col.tmdb, col.items.map(function (it) { return it.t; })); });
                });
            },

            cartoons: function (pane) {
                STUDIOS.forEach(function (st) {
                    var list = pick(function (it, col, s) { return s === st && col.kind === 'cartoon'; });
                    if (list.length) fillLine(self, self.line(pane, st.name, logo(studioChannel(st))), list, meta);
                });
            },

            studios: function (pane) {
                var grid = $('<div class="ss-grid"></div>');
                STUDIOS.forEach(function (st) { if (st.news) grid.append(self.bind(studioCard(st))); });
                pane.append(grid);
            }
        };
    }

    function headEl(title, sub, badge) {
        var head = $('<div class="ss-head"><div style="min-width:0"><div class="ss-head__title"></div><div class="ss-head__sub"></div></div></div>');
        head.find('.ss-head__title').text(title);
        head.find('.ss-head__sub').text(sub || '');
        if (badge) head.prepend(badge);
        return head;
    }

    /* ==================== СТУДІЯ ==================== */

    function StudioPage(object) {
        var self = this, st = findStudio(object.studio);
        basePage(self);

        this.create = function () {
            var html = self.mount(), ids = [];
            pick(function (it, col, s) { return s === st; }).forEach(function (x) { ids = ids.concat(itemPlaylists(x.it)); });
            loadAll(ids, function (meta) {
                if (self.dead) return;
                self.page.append(headEl(st.name, st.tagline, badgeEl(st)));
                var news = self.line(self.page, 'Нові відео');
                news.el.hide();
                loadNews(st, function (videos) {
                    if (self.dead) return;
                    if (!videos.length) return news.el.remove();
                    videos.forEach(function (v, i) { news.add(videoCard(videos, i, {})); });
                    news.el.show();
                    self.refresh();
                });
                st.collections.forEach(function (col) {
                    if (col.items.length) fillLine(self, self.line(self.page, col.title), col.items.map(function (it) { return { it: it, st: st, col: col }; }), meta);
                    if (col.tmdb) companyLine(self, self.page, st, col.tmdb, col.items.map(function (it) { return it.t; }));
                });
                self.ready();
            });
            return html;
        };
    }

    /* ==================== УСІ ВИПУСКИ / СЕРІЇ ==================== */

    function VideoList(object) {
        var self = this, st = findStudio(object.studio);
        var grid = $('<div class="ss-grid"></div>');
        var token = '', loading = false, finished = false, all = [];
        basePage(self);
        self.net = new Lampa.Reguest();

        this.create = function () {
            var html = self.mount();
            var head = headEl(object.title || '', object.channel_title || st.name);
            self.page.append(head).append(grid);
            var ch = object.channel;
            loadLogos(ch ? { x: { channel: ch } } : {}, function () {
                head.prepend(badgeEl(ch ? { name: object.channel_title || 'YouTube', news: 'UU' + ch.slice(2) } : st));
            });
            self.scroll.onEnd = function () { self.next(); };
            self.next(true);
            return html;
        };

        this.next = function (first) {
            if (loading || finished) return;
            loading = true;
            fetchPlaylist(self.net, object.playlist, token, 50, function (videos, next) {
                if (self.dead) return;
                loading = false;
                token = next;
                if (!next) finished = true;
                videos.forEach(function (v) {
                    all.push(v);
                    grid.append(self.bind(videoCard(all, all.length - 1, { badge: v.duration ? clock(v.duration) : '' })));
                });
                if (!videos.length && next) return self.next(first); // на сторінці були лише Shorts
                if (first && !all.length) return self.empty('У цьому плейлисті немає відео');
                if (first) self.ready(); else self.refresh();
            }, function (err) {
                loading = false;
                if (first) self.empty(err);
            });
        };

        this.empty = function (text) {
            var empty = new Lampa.Empty({ descr: text });
            self.html.empty().append(empty.render());
            this.start = empty.start;
            self.ready();
        };
    }

    /* ==================== СТОРІНКА КОМІКА ==================== */

    function ComicPage(object) {
        var self = this;
        var comic = COMICS.filter(function (c) { return c.name === object.comic; })[0] || COMICS[0];
        basePage(self);

        this.create = function () {
            var html = self.mount();
            var shows = comic.shows.map(resolveItem).filter(Boolean);
            var ids = [];
            shows.forEach(function (r) { ids = ids.concat(itemPlaylists(r.it)); });

            loadAll(ids, function (meta) {
                loadLogos(comicChannels(), function () {
                    loadPeople(function (people) {
                        loadCredits(comic, function (credits) {
                            if (self.dead) return;
                            var buttons = [rateButton(comic, true)];
                            if (comic.channel) buttons.push(button('Канал на YouTube', ICONS.youtube, function () { openChannel(comic.channel, comic.name); }));
                            buttons.push(button('Усі відео', ICONS.search, function () { openSearch(comic.name); }));
                            var hero = comicHero([comic], people, '');
                            hero.actions(buttons);
                            buttons.forEach(function (b) { self.bind(b, hero); });
                            self.page.append(hero);

                            if (shows.length) fillLine(self, self.line(self.page, 'Шоу та серіали на YouTube'), shows, meta);
                            [['movie', 'Фільми', 'movie'], ['tv', 'Серіали', 'tv'], ['show', 'Участь у телешоу', 'tv']].forEach(function (g) {
                                if (!credits[g[0]].length) return;
                                var line = self.line(self.page, g[1]);
                                credits[g[0]].forEach(function (card) { line.add(posterCard(card, g[2])); });
                            });
                            self.ready();
                            loadRatings();
                        });
                    });
                });
            });
            return html;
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
        var all = [], grid = null, more = null, loading = false;
        basePage(self);
        self.net = new Lampa.Reguest();

        this.create = function () {
            var html = self.mount();
            var tools = $('<div class="ss-tools"></div>');
            KINDS.forEach(function (k) {
                var b = button(k.title, '', function () { if (k.id !== kind.id) Lampa.Activity.replace({ kind: k.id }); });
                tools.append(self.bind(b.toggleClass('ss-btn--on', k.id === kind.id), tools));
            });
            tools.append(self.bind(button('Новий пошук', ICONS.search, askSearch), tools));
            self.page.append(headEl(object.query, 'Результати з усього YouTube')).append(tools);

            self.catalog(function () { self.load('', self.ready); });
            return html;
        };

        /* Те саме з каталогу Lampa: фільм або серіал відкриється карткою */
        this.catalog = function (done) {
            self.net.silent(tmdbUrl('search/multi?query=' + encodeURIComponent(object.query)), function (json) {
                var list = (json.results || []).filter(function (r) {
                    return r.poster_path && (r.media_type === 'movie' && kind.id !== 'series' || r.media_type === 'tv' && kind.id !== 'movie');
                }).slice(0, 12);
                if (list.length) {
                    var line = self.line(self.page, 'Є в Lampa');
                    list.forEach(function (r) { line.add(posterCard(r, r.media_type)); });
                }
                done();
            }, function () { done(); });
        };

        this.load = function (token, done) {
            if (loading) return;
            loading = true;
            searchYoutube(self.net, object.query, kind, token, function (res) {
                var meta = {};
                res.channels.concat(res.playlists, res.videos).forEach(function (v) { if (v.channel) meta[v.channel] = { channel: v.channel }; });
                loadLogos(meta, function () {
                    loading = false;
                    if (self.dead) return;
                    self.show(res);
                    done();
                });
            }, function (err) {
                loading = false;
                if (more) { more.find('span').text('Показати ще'); Lampa.Noty.show(err); }
                else self.page.append($('<div class="ss-note"></div>').text(err));
                done();
            });
        };

        this.show = function (res) {
            var added = null, again = !!grid;
            if (more) { more.remove(); more = null; }

            if (!grid) {
                if (res.channels.length) {
                    var ch = self.line(self.page, 'Канали');
                    res.channels.forEach(function (c) {
                        ch.add(wideCard({ title: c.title, meta: 'Канал YouTube', img: c.img, onEnter: function () { openChannel(c.id, c.title); } }));
                    });
                }
                if (res.playlists.length) {
                    var pl = self.line(self.page, 'Серіали та добірки');
                    res.playlists.forEach(function (p) {
                        pl.add(wideCard({
                            title: p.title, meta: p.channelTitle, img: p.img, logo: logo(p.channel), badge: 'Плейлист',
                            onEnter: function () {
                                Lampa.Activity.push({ url: '', title: p.title, component: PLUGIN + '_videos', playlist: p.id, studio: '', channel: p.channel, channel_title: p.channelTitle, page: 1 });
                            }
                        }));
                    });
                }
                if (res.videos.length) self.page.append('<div class="ss-line__head"><div class="ss-line__title">Відео</div></div>');
                grid = $('<div class="ss-grid"></div>');
                self.page.append(grid);
                if (!res.videos.length && !res.playlists.length && !res.channels.length) self.page.append('<div class="ss-note">На YouTube нічого не знайдено. Спробуйте коротший запит</div>');
            }

            res.videos.forEach(function (v) {
                all.push(v);
                var card = self.bind(videoCard(all, all.length - 1, { meta: v.channelTitle, logo: logo(v.channel), badge: v.duration ? clock(v.duration) : '' }));
                if (!added) added = card[0];
                grid.append(card);
            });

            if (res.next) {
                more = self.bind(button('Показати ще', '', function () {
                    if (loading) return;
                    more.find('span').text('Завантаження');
                    self.load(res.next, self.refresh);
                }));
                self.page.append($('<div class="ss-tools"></div>').append(more));
            }
            if (again) self.last = added;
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
        Lampa.Component.add(PLUGIN + '_studio', StudioPage);
        Lampa.Component.add(PLUGIN + '_videos', VideoList);
        Lampa.Component.add(PLUGIN + '_comic', ComicPage);
        Lampa.Component.add(PLUGIN + '_search', SearchPage);
        Lampa.Listener.follow('full', addCardButton);
        addSettings();
        addMenu();
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();
