/*
 * PCS New Year 2027 — temporary decorative Earth overlay, not observations.
 * Coordinates: IANA tzdb 2026c, public-domain zone.tab
 * (one geographic country/time-zone reference point per row, not boundaries).
 * UTC epoch seconds use Node ICU 78.3 / tzdb 2026e for local 2027-01-01 00:00:00.
 * No network, no sound, no mutations to shared renderer / data / camera.
 */
(function (root) {
  "use strict";
  const REGIONS = [
    ["Pacific/Kiritimati",1.866667,-157.333333,1798711200],
    ["Pacific/Chatham",-43.95,-176.55,1798712100],
    ["Antarctica/McMurdo",-77.833333,166.6,1798714800],
    ["Pacific/Apia",-13.833333,-171.733333,1798714800],
    ["Pacific/Auckland",-36.866667,174.766667,1798714800],
    ["Pacific/Fakaofo",-9.366667,-171.233333,1798714800],
    ["Pacific/Kanton",-2.783333,-171.716667,1798714800],
    ["Pacific/Tongatapu",-21.133333,-175.2,1798714800],
    ["Asia/Anadyr",64.75,177.483333,1798718400],
    ["Asia/Kamchatka",53.016667,158.65,1798718400],
    ["Pacific/Fiji",-18.133333,178.416667,1798718400],
    ["Pacific/Funafuti",-8.516667,179.216667,1798718400],
    ["Pacific/Kwajalein",9.083333,167.333333,1798718400],
    ["Pacific/Majuro",7.15,171.2,1798718400],
    ["Pacific/Nauru",-0.516667,166.916667,1798718400],
    ["Pacific/Norfolk",-29.05,167.966667,1798718400],
    ["Pacific/Tarawa",1.416667,173,1798718400],
    ["Pacific/Wake",19.283333,166.616667,1798718400],
    ["Pacific/Wallis",-13.3,-176.166667,1798718400],
    ["Antarctica/Macquarie",-54.5,158.95,1798722000],
    ["Asia/Magadan",59.566667,150.8,1798722000],
    ["Asia/Sakhalin",46.966667,142.7,1798722000],
    ["Asia/Srednekolymsk",67.466667,153.716667,1798722000],
    ["Australia/Hobart",-42.883333,147.316667,1798722000],
    ["Australia/Lord_Howe",-31.55,159.083333,1798722000],
    ["Australia/Melbourne",-37.816667,144.966667,1798722000],
    ["Australia/Sydney",-33.866667,151.216667,1798722000],
    ["Pacific/Bougainville",-6.216667,155.566667,1798722000],
    ["Pacific/Efate",-17.666667,168.416667,1798722000],
    ["Pacific/Guadalcanal",-9.533333,160.2,1798722000],
    ["Pacific/Kosrae",5.316667,162.983333,1798722000],
    ["Pacific/Noumea",-22.266667,166.45,1798722000],
    ["Pacific/Pohnpei",6.966667,158.216667,1798722000],
    ["Australia/Adelaide",-34.916667,138.583333,1798723800],
    ["Australia/Broken_Hill",-31.95,141.45,1798723800],
    ["Antarctica/DumontDUrville",-66.666667,140.016667,1798725600],
    ["Asia/Ust-Nera",64.560278,143.226667,1798725600],
    ["Asia/Vladivostok",43.166667,131.933333,1798725600],
    ["Australia/Brisbane",-27.466667,153.033333,1798725600],
    ["Australia/Lindeman",-20.266667,149,1798725600],
    ["Pacific/Chuuk",7.416667,151.783333,1798725600],
    ["Pacific/Guam",13.466667,144.75,1798725600],
    ["Pacific/Port_Moresby",-9.5,147.166667,1798725600],
    ["Pacific/Saipan",15.2,145.75,1798725600],
    ["Australia/Darwin",-12.466667,130.833333,1798727400],
    ["Asia/Chita",52.05,113.466667,1798729200],
    ["Asia/Dili",-8.55,125.583333,1798729200],
    ["Asia/Jayapura",-2.533333,140.7,1798729200],
    ["Asia/Khandyga",62.656389,135.553889,1798729200],
    ["Asia/Pyongyang",39.016667,125.75,1798729200],
    ["Asia/Seoul",37.55,126.966667,1798729200],
    ["Asia/Tokyo",35.654444,139.744722,1798729200],
    ["Asia/Yakutsk",62,129.666667,1798729200],
    ["Pacific/Palau",7.333333,134.483333,1798729200],
    ["Australia/Eucla",-31.716667,128.866667,1798730100],
    ["Antarctica/Casey",-66.283333,110.516667,1798732800],
    ["Asia/Brunei",4.933333,114.916667,1798732800],
    ["Asia/Hong_Kong",22.283333,114.15,1798732800],
    ["Asia/Irkutsk",52.266667,104.333333,1798732800],
    ["Asia/Kuala_Lumpur",3.166667,101.7,1798732800],
    ["Asia/Kuching",1.55,110.333333,1798732800],
    ["Asia/Macau",22.197222,113.541667,1798732800],
    ["Asia/Makassar",-5.116667,119.4,1798732800],
    ["Asia/Manila",14.586667,120.967778,1798732800],
    ["Asia/Shanghai",31.233333,121.466667,1798732800],
    ["Asia/Singapore",1.283333,103.85,1798732800],
    ["Asia/Taipei",25.05,121.5,1798732800],
    ["Asia/Ulaanbaatar",47.916667,106.883333,1798732800],
    ["Australia/Perth",-31.95,115.85,1798732800],
    ["Antarctica/Davis",-68.583333,77.966667,1798736400],
    ["Asia/Bangkok",13.75,100.516667,1798736400],
    ["Asia/Barnaul",53.366667,83.75,1798736400],
    ["Asia/Ho_Chi_Minh",10.75,106.666667,1798736400],
    ["Asia/Hovd",48.016667,91.65,1798736400],
    ["Asia/Jakarta",-6.166667,106.8,1798736400],
    ["Asia/Krasnoyarsk",56.016667,92.833333,1798736400],
    ["Asia/Novokuznetsk",53.75,87.116667,1798736400],
    ["Asia/Novosibirsk",55.033333,82.916667,1798736400],
    ["Asia/Phnom_Penh",11.55,104.916667,1798736400],
    ["Asia/Pontianak",-0.033333,109.333333,1798736400],
    ["Asia/Tomsk",56.5,84.966667,1798736400],
    ["Asia/Vientiane",17.966667,102.6,1798736400],
    ["Indian/Christmas",-10.416667,105.716667,1798736400],
    ["Asia/Yangon",16.783333,96.166667,1798738200],
    ["Indian/Cocos",-12.166667,96.916667,1798738200],
    ["Asia/Bishkek",42.9,74.6,1798740000],
    ["Asia/Dhaka",23.716667,90.416667,1798740000],
    ["Asia/Omsk",55,73.4,1798740000],
    ["Asia/Thimphu",27.466667,89.65,1798740000],
    ["Asia/Urumqi",43.8,87.583333,1798740000],
    ["Indian/Chagos",-7.333333,72.416667,1798740000],
    ["Asia/Kathmandu",27.716667,85.316667,1798740900],
    ["Asia/Colombo",6.933333,79.85,1798741800],
    ["Asia/Kolkata",22.533333,88.366667,1798741800],
    ["Antarctica/Mawson",-67.6,62.883333,1798743600],
    ["Antarctica/Vostok",-78.4,106.9,1798743600],
    ["Asia/Almaty",43.25,76.95,1798743600],
    ["Asia/Aqtau",44.516667,50.266667,1798743600],
    ["Asia/Aqtobe",50.283333,57.166667,1798743600],
    ["Asia/Ashgabat",37.95,58.383333,1798743600],
    ["Asia/Atyrau",47.116667,51.933333,1798743600],
    ["Asia/Dushanbe",38.583333,68.8,1798743600],
    ["Asia/Karachi",24.866667,67.05,1798743600],
    ["Asia/Oral",51.216667,51.35,1798743600],
    ["Asia/Qostanay",53.2,63.616667,1798743600],
    ["Asia/Qyzylorda",44.8,65.466667,1798743600],
    ["Asia/Samarkand",39.666667,66.8,1798743600],
    ["Asia/Tashkent",41.333333,69.3,1798743600],
    ["Asia/Yekaterinburg",56.85,60.6,1798743600],
    ["Indian/Kerguelen",-49.352778,70.2175,1798743600],
    ["Indian/Maldives",4.166667,73.5,1798743600],
    ["Asia/Kabul",34.516667,69.2,1798745400],
    ["Asia/Baku",40.383333,49.85,1798747200],
    ["Asia/Dubai",25.3,55.3,1798747200],
    ["Asia/Muscat",23.6,58.583333,1798747200],
    ["Asia/Tbilisi",41.716667,44.816667,1798747200],
    ["Asia/Yerevan",40.183333,44.5,1798747200],
    ["Europe/Astrakhan",46.35,48.05,1798747200],
    ["Europe/Samara",53.2,50.15,1798747200],
    ["Europe/Saratov",51.566667,46.033333,1798747200],
    ["Europe/Ulyanovsk",54.333333,48.4,1798747200],
    ["Indian/Mahe",-4.666667,55.466667,1798747200],
    ["Indian/Mauritius",-20.166667,57.5,1798747200],
    ["Indian/Reunion",-20.866667,55.466667,1798747200],
    ["Asia/Tehran",35.666667,51.433333,1798749000],
    ["Africa/Addis_Ababa",9.033333,38.7,1798750800],
    ["Africa/Asmara",15.333333,38.883333,1798750800],
    ["Africa/Dar_es_Salaam",-6.8,39.283333,1798750800],
    ["Africa/Djibouti",11.6,43.15,1798750800],
    ["Africa/Kampala",0.316667,32.416667,1798750800],
    ["Africa/Mogadishu",2.066667,45.366667,1798750800],
    ["Africa/Nairobi",-1.283333,36.816667,1798750800],
    ["Antarctica/Syowa",-69.006111,39.59,1798750800],
    ["Asia/Aden",12.75,45.2,1798750800],
    ["Asia/Amman",31.95,35.933333,1798750800],
    ["Asia/Baghdad",33.35,44.416667,1798750800],
    ["Asia/Bahrain",26.383333,50.583333,1798750800],
    ["Asia/Damascus",33.5,36.3,1798750800],
    ["Asia/Kuwait",29.333333,47.983333,1798750800],
    ["Asia/Qatar",25.283333,51.533333,1798750800],
    ["Asia/Riyadh",24.633333,46.716667,1798750800],
    ["Europe/Istanbul",41.016667,28.966667,1798750800],
    ["Europe/Kirov",58.6,49.65,1798750800],
    ["Europe/Minsk",53.9,27.566667,1798750800],
    ["Europe/Moscow",55.755833,37.617778,1798750800],
    ["Europe/Simferopol",44.95,34.1,1798750800],
    ["Europe/Volgograd",48.733333,44.416667,1798750800],
    ["Indian/Antananarivo",-18.916667,47.516667,1798750800],
    ["Indian/Comoro",-11.683333,43.266667,1798750800],
    ["Indian/Mayotte",-12.783333,45.233333,1798750800],
    ["Africa/Blantyre",-15.783333,35,1798754400],
    ["Africa/Bujumbura",-3.383333,29.366667,1798754400],
    ["Africa/Cairo",30.05,31.25,1798754400],
    ["Africa/Gaborone",-24.65,25.916667,1798754400],
    ["Africa/Harare",-17.833333,31.05,1798754400],
    ["Africa/Johannesburg",-26.25,28,1798754400],
    ["Africa/Juba",4.85,31.616667,1798754400],
    ["Africa/Khartoum",15.6,32.533333,1798754400],
    ["Africa/Kigali",-1.95,30.066667,1798754400],
    ["Africa/Lubumbashi",-11.666667,27.466667,1798754400],
    ["Africa/Lusaka",-15.416667,28.283333,1798754400],
    ["Africa/Maputo",-25.966667,32.583333,1798754400],
    ["Africa/Maseru",-29.466667,27.5,1798754400],
    ["Africa/Mbabane",-26.3,31.1,1798754400],
    ["Africa/Tripoli",32.9,13.183333,1798754400],
    ["Africa/Windhoek",-22.566667,17.1,1798754400],
    ["Asia/Beirut",33.883333,35.5,1798754400],
    ["Asia/Famagusta",35.116667,33.95,1798754400],
    ["Asia/Gaza",31.5,34.466667,1798754400],
    ["Asia/Hebron",31.533333,35.095,1798754400],
    ["Asia/Jerusalem",31.780556,35.223889,1798754400],
    ["Asia/Nicosia",35.166667,33.366667,1798754400],
    ["Europe/Athens",37.966667,23.716667,1798754400],
    ["Europe/Bucharest",44.433333,26.1,1798754400],
    ["Europe/Chisinau",47,28.833333,1798754400],
    ["Europe/Helsinki",60.166667,24.966667,1798754400],
    ["Europe/Kaliningrad",54.716667,20.5,1798754400],
    ["Europe/Kyiv",50.433333,30.516667,1798754400],
    ["Europe/Mariehamn",60.1,19.95,1798754400],
    ["Europe/Riga",56.95,24.1,1798754400],
    ["Europe/Sofia",42.683333,23.316667,1798754400],
    ["Europe/Tallinn",59.416667,24.75,1798754400],
    ["Europe/Vilnius",54.683333,25.316667,1798754400],
    ["Africa/Algiers",36.783333,3.05,1798758000],
    ["Africa/Bangui",4.366667,18.583333,1798758000],
    ["Africa/Brazzaville",-4.266667,15.283333,1798758000],
    ["Africa/Ceuta",35.883333,-5.316667,1798758000],
    ["Africa/Douala",4.05,9.7,1798758000],
    ["Africa/Kinshasa",-4.3,15.3,1798758000],
    ["Africa/Lagos",6.45,3.4,1798758000],
    ["Africa/Libreville",0.383333,9.45,1798758000],
    ["Africa/Luanda",-8.8,13.233333,1798758000],
    ["Africa/Malabo",3.75,8.783333,1798758000],
    ["Africa/Ndjamena",12.116667,15.05,1798758000],
    ["Africa/Niamey",13.516667,2.116667,1798758000],
    ["Africa/Porto-Novo",6.483333,2.616667,1798758000],
    ["Africa/Tunis",36.8,10.183333,1798758000],
    ["Arctic/Longyearbyen",78,16,1798758000],
    ["Europe/Amsterdam",52.366667,4.9,1798758000],
    ["Europe/Andorra",42.5,1.516667,1798758000],
    ["Europe/Belgrade",44.833333,20.5,1798758000],
    ["Europe/Berlin",52.5,13.366667,1798758000],
    ["Europe/Bratislava",48.15,17.116667,1798758000],
    ["Europe/Brussels",50.833333,4.333333,1798758000],
    ["Europe/Budapest",47.5,19.083333,1798758000],
    ["Europe/Busingen",47.7,8.683333,1798758000],
    ["Europe/Copenhagen",55.666667,12.583333,1798758000],
    ["Europe/Gibraltar",36.133333,-5.35,1798758000],
    ["Europe/Ljubljana",46.05,14.516667,1798758000],
    ["Europe/Luxembourg",49.6,6.15,1798758000],
    ["Europe/Madrid",40.4,-3.683333,1798758000],
    ["Europe/Malta",35.9,14.516667,1798758000],
    ["Europe/Monaco",43.7,7.383333,1798758000],
    ["Europe/Oslo",59.916667,10.75,1798758000],
    ["Europe/Paris",48.866667,2.333333,1798758000],
    ["Europe/Podgorica",42.433333,19.266667,1798758000],
    ["Europe/Prague",50.083333,14.433333,1798758000],
    ["Europe/Rome",41.9,12.483333,1798758000],
    ["Europe/San_Marino",43.916667,12.466667,1798758000],
    ["Europe/Sarajevo",43.866667,18.416667,1798758000],
    ["Europe/Skopje",41.983333,21.433333,1798758000],
    ["Europe/Stockholm",59.333333,18.05,1798758000],
    ["Europe/Tirane",41.333333,19.833333,1798758000],
    ["Europe/Vaduz",47.15,9.516667,1798758000],
    ["Europe/Vatican",41.902222,12.453056,1798758000],
    ["Europe/Vienna",48.216667,16.333333,1798758000],
    ["Europe/Warsaw",52.25,21,1798758000],
    ["Europe/Zagreb",45.8,15.966667,1798758000],
    ["Europe/Zurich",47.383333,8.533333,1798758000],
    ["Africa/Abidjan",5.316667,-4.033333,1798761600],
    ["Africa/Accra",5.55,-0.216667,1798761600],
    ["Africa/Bamako",12.65,-8,1798761600],
    ["Africa/Banjul",13.466667,-16.65,1798761600],
    ["Africa/Bissau",11.85,-15.583333,1798761600],
    ["Africa/Casablanca",33.65,-7.583333,1798761600],
    ["Africa/Conakry",9.516667,-13.716667,1798761600],
    ["Africa/Dakar",14.666667,-17.433333,1798761600],
    ["Africa/El_Aaiun",27.15,-13.2,1798761600],
    ["Africa/Freetown",8.5,-13.25,1798761600],
    ["Africa/Lome",6.133333,1.216667,1798761600],
    ["Africa/Monrovia",6.3,-10.783333,1798761600],
    ["Africa/Nouakchott",18.1,-15.95,1798761600],
    ["Africa/Ouagadougou",12.366667,-1.516667,1798761600],
    ["Africa/Sao_Tome",0.333333,6.733333,1798761600],
    ["America/Danmarkshavn",76.766667,-18.666667,1798761600],
    ["Antarctica/Troll",-72.011389,2.535,1798761600],
    ["Atlantic/Canary",28.1,-15.4,1798761600],
    ["Atlantic/Faroe",62.016667,-6.766667,1798761600],
    ["Atlantic/Madeira",32.633333,-16.9,1798761600],
    ["Atlantic/Reykjavik",64.15,-21.85,1798761600],
    ["Atlantic/St_Helena",-15.916667,-5.7,1798761600],
    ["Europe/Dublin",53.333333,-6.25,1798761600],
    ["Europe/Guernsey",49.454722,-2.536111,1798761600],
    ["Europe/Isle_of_Man",54.15,-4.466667,1798761600],
    ["Europe/Jersey",49.183611,-2.106667,1798761600],
    ["Europe/Lisbon",38.716667,-9.133333,1798761600],
    ["Europe/London",51.508333,-0.125278,1798761600],
    ["Atlantic/Azores",37.733333,-25.666667,1798765200],
    ["Atlantic/Cape_Verde",14.916667,-23.516667,1798765200],
    ["America/Noronha",-3.85,-32.416667,1798768800],
    ["America/Nuuk",64.183333,-51.733333,1798768800],
    ["America/Scoresbysund",70.483333,-21.966667,1798768800],
    ["Atlantic/South_Georgia",-54.266667,-36.533333,1798768800],
    ["America/Araguaina",-7.2,-48.2,1798772400],
    ["America/Argentina/Buenos_Aires",-34.6,-58.45,1798772400],
    ["America/Argentina/Catamarca",-28.466667,-65.783333,1798772400],
    ["America/Argentina/Cordoba",-31.4,-64.183333,1798772400],
    ["America/Argentina/Jujuy",-24.183333,-65.3,1798772400],
    ["America/Argentina/La_Rioja",-29.433333,-66.85,1798772400],
    ["America/Argentina/Mendoza",-32.883333,-68.816667,1798772400],
    ["America/Argentina/Rio_Gallegos",-51.633333,-69.216667,1798772400],
    ["America/Argentina/Salta",-24.783333,-65.416667,1798772400],
    ["America/Argentina/San_Juan",-31.533333,-68.516667,1798772400],
    ["America/Argentina/San_Luis",-33.316667,-66.35,1798772400],
    ["America/Argentina/Tucuman",-26.816667,-65.216667,1798772400],
    ["America/Argentina/Ushuaia",-54.8,-68.3,1798772400],
    ["America/Asuncion",-25.266667,-57.666667,1798772400],
    ["America/Bahia",-12.983333,-38.516667,1798772400],
    ["America/Belem",-1.45,-48.483333,1798772400],
    ["America/Cayenne",4.933333,-52.333333,1798772400],
    ["America/Coyhaique",-45.566667,-72.066667,1798772400],
    ["America/Fortaleza",-3.716667,-38.5,1798772400],
    ["America/Maceio",-9.666667,-35.716667,1798772400],
    ["America/Miquelon",47.05,-56.333333,1798772400],
    ["America/Montevideo",-34.909167,-56.2125,1798772400],
    ["America/Paramaribo",5.833333,-55.166667,1798772400],
    ["America/Punta_Arenas",-53.15,-70.916667,1798772400],
    ["America/Recife",-8.05,-34.9,1798772400],
    ["America/Santarem",-2.433333,-54.866667,1798772400],
    ["America/Santiago",-33.45,-70.666667,1798772400],
    ["America/Sao_Paulo",-23.533333,-46.616667,1798772400],
    ["Antarctica/Palmer",-64.8,-64.1,1798772400],
    ["Antarctica/Rothera",-67.566667,-68.133333,1798772400],
    ["Atlantic/Stanley",-51.7,-57.85,1798772400],
    ["America/St_Johns",47.566667,-52.716667,1798774200],
    ["America/Anguilla",18.2,-63.066667,1798776000],
    ["America/Antigua",17.05,-61.8,1798776000],
    ["America/Aruba",12.5,-69.966667,1798776000],
    ["America/Barbados",13.1,-59.616667,1798776000],
    ["America/Blanc-Sablon",51.416667,-57.116667,1798776000],
    ["America/Boa_Vista",2.816667,-60.666667,1798776000],
    ["America/Campo_Grande",-20.45,-54.616667,1798776000],
    ["America/Caracas",10.5,-66.933333,1798776000],
    ["America/Cuiaba",-15.583333,-56.083333,1798776000],
    ["America/Curacao",12.183333,-69,1798776000],
    ["America/Dominica",15.3,-61.4,1798776000],
    ["America/Glace_Bay",46.2,-59.95,1798776000],
    ["America/Goose_Bay",53.333333,-60.416667,1798776000],
    ["America/Grenada",12.05,-61.75,1798776000],
    ["America/Guadeloupe",16.233333,-61.533333,1798776000],
    ["America/Guyana",6.8,-58.166667,1798776000],
    ["America/Halifax",44.65,-63.6,1798776000],
    ["America/Kralendijk",12.150833,-68.276667,1798776000],
    ["America/La_Paz",-16.5,-68.15,1798776000],
    ["America/Lower_Princes",18.051389,-63.047222,1798776000],
    ["America/Manaus",-3.133333,-60.016667,1798776000],
    ["America/Marigot",18.066667,-63.083333,1798776000],
    ["America/Martinique",14.6,-61.083333,1798776000],
    ["America/Moncton",46.1,-64.783333,1798776000],
    ["America/Montserrat",16.716667,-62.216667,1798776000],
    ["America/Port_of_Spain",10.65,-61.516667,1798776000],
    ["America/Porto_Velho",-8.766667,-63.9,1798776000],
    ["America/Puerto_Rico",18.468333,-66.106111,1798776000],
    ["America/Santo_Domingo",18.466667,-69.9,1798776000],
    ["America/St_Barthelemy",17.883333,-62.85,1798776000],
    ["America/St_Kitts",17.3,-62.716667,1798776000],
    ["America/St_Lucia",14.016667,-61,1798776000],
    ["America/St_Thomas",18.35,-64.933333,1798776000],
    ["America/St_Vincent",13.15,-61.233333,1798776000],
    ["America/Thule",76.566667,-68.783333,1798776000],
    ["America/Tortola",18.45,-64.616667,1798776000],
    ["Atlantic/Bermuda",32.283333,-64.766667,1798776000],
    ["America/Atikokan",48.758611,-91.621667,1798779600],
    ["America/Bogota",4.6,-74.083333,1798779600],
    ["America/Cancun",21.083333,-86.766667,1798779600],
    ["America/Cayman",19.3,-81.383333,1798779600],
    ["America/Detroit",42.331389,-83.045833,1798779600],
    ["America/Eirunepe",-6.666667,-69.866667,1798779600],
    ["America/Grand_Turk",21.466667,-71.133333,1798779600],
    ["America/Guayaquil",-2.166667,-79.833333,1798779600],
    ["America/Havana",23.133333,-82.366667,1798779600],
    ["America/Indiana/Indianapolis",39.768333,-86.158056,1798779600],
    ["America/Indiana/Marengo",38.375556,-86.344722,1798779600],
    ["America/Indiana/Petersburg",38.491944,-87.278611,1798779600],
    ["America/Indiana/Vevay",38.747778,-85.067222,1798779600],
    ["America/Indiana/Vincennes",38.677222,-87.528611,1798779600],
    ["America/Indiana/Winamac",41.051389,-86.603056,1798779600],
    ["America/Iqaluit",63.733333,-68.466667,1798779600],
    ["America/Jamaica",17.968056,-76.793333,1798779600],
    ["America/Kentucky/Louisville",38.254167,-85.759444,1798779600],
    ["America/Kentucky/Monticello",36.829722,-84.849167,1798779600],
    ["America/Lima",-12.05,-77.05,1798779600],
    ["America/Nassau",25.083333,-77.35,1798779600],
    ["America/New_York",40.714167,-74.006389,1798779600],
    ["America/Panama",8.966667,-79.533333,1798779600],
    ["America/Port-au-Prince",18.533333,-72.333333,1798779600],
    ["America/Rio_Branco",-9.966667,-67.8,1798779600],
    ["America/Toronto",43.65,-79.383333,1798779600],
    ["America/Winnipeg",49.883333,-97.15,1798779600],
    ["Pacific/Easter",-27.15,-109.433333,1798779600],
    ["America/Bahia_Banderas",20.8,-105.25,1798783200],
    ["America/Belize",17.5,-88.2,1798783200],
    ["America/Chicago",41.85,-87.65,1798783200],
    ["America/Chihuahua",28.633333,-106.083333,1798783200],
    ["America/Costa_Rica",9.933333,-84.083333,1798783200],
    ["America/Edmonton",53.55,-113.466667,1798783200],
    ["America/El_Salvador",13.7,-89.2,1798783200],
    ["America/Guatemala",14.633333,-90.516667,1798783200],
    ["America/Indiana/Knox",41.295833,-86.625,1798783200],
    ["America/Indiana/Tell_City",37.953056,-86.761389,1798783200],
    ["America/Inuvik",68.349722,-133.716667,1798783200],
    ["America/Managua",12.15,-86.283333,1798783200],
    ["America/Matamoros",25.833333,-97.5,1798783200],
    ["America/Menominee",45.107778,-87.614167,1798783200],
    ["America/Merida",20.966667,-89.616667,1798783200],
    ["America/Mexico_City",19.4,-99.15,1798783200],
    ["America/Monterrey",25.666667,-100.316667,1798783200],
    ["America/North_Dakota/Beulah",47.264167,-101.777778,1798783200],
    ["America/North_Dakota/Center",47.116389,-101.299167,1798783200],
    ["America/North_Dakota/New_Salem",46.845,-101.410833,1798783200],
    ["America/Ojinaga",29.566667,-104.416667,1798783200],
    ["America/Rankin_Inlet",62.816667,-92.083056,1798783200],
    ["America/Regina",50.4,-104.65,1798783200],
    ["America/Resolute",74.695556,-94.829167,1798783200],
    ["America/Swift_Current",50.283333,-107.833333,1798783200],
    ["America/Tegucigalpa",14.1,-87.216667,1798783200],
    ["Pacific/Galapagos",-0.9,-89.6,1798783200],
    ["America/Boise",43.613611,-116.2025,1798786800],
    ["America/Cambridge_Bay",69.113889,-105.052778,1798786800],
    ["America/Ciudad_Juarez",31.733333,-106.483333,1798786800],
    ["America/Creston",49.1,-116.516667,1798786800],
    ["America/Dawson",64.066667,-139.416667,1798786800],
    ["America/Dawson_Creek",55.766667,-120.233333,1798786800],
    ["America/Denver",39.739167,-104.984167,1798786800],
    ["America/Fort_Nelson",58.8,-122.7,1798786800],
    ["America/Hermosillo",29.066667,-110.966667,1798786800],
    ["America/Mazatlan",23.216667,-106.416667,1798786800],
    ["America/Phoenix",33.448333,-112.073333,1798786800],
    ["America/Vancouver",49.266667,-123.116667,1798786800],
    ["America/Whitehorse",60.716667,-135.05,1798786800],
    ["America/Los_Angeles",34.052222,-118.242778,1798790400],
    ["America/Tijuana",32.533333,-117.016667,1798790400],
    ["Pacific/Pitcairn",-25.066667,-130.083333,1798790400],
    ["America/Anchorage",61.218056,-149.900278,1798794000],
    ["America/Juneau",58.301944,-134.419722,1798794000],
    ["America/Metlakatla",55.126944,-131.576389,1798794000],
    ["America/Nome",64.501111,-165.406389,1798794000],
    ["America/Sitka",57.176389,-135.301944,1798794000],
    ["America/Yakutat",59.546944,-139.727222,1798794000],
    ["Pacific/Gambier",-23.133333,-134.95,1798794000],
    ["Pacific/Marquesas",-9,-139.5,1798795800],
    ["America/Adak",51.88,-176.658056,1798797600],
    ["Pacific/Honolulu",21.306944,-157.858333,1798797600],
    ["Pacific/Rarotonga",-21.233333,-159.766667,1798797600],
    ["Pacific/Tahiti",-17.533333,-149.566667,1798797600],
    ["Pacific/Midway",28.216667,-177.366667,1798801200],
    ["Pacific/Niue",-19.016667,-169.916667,1798801200],
    ["Pacific/Pago_Pago",-14.266667,-170.7,1798801200],
  ];
  const WINDOW_MS = 10 * 60 * 1000;
  const START = REGIONS[0][3] * 1000;
  const END = REGIONS[REGIONS.length - 1][3] * 1000 + WINDOW_MS;
  const activeAt = (now) => REGIONS.filter(r => now >= r[3] * 1000 && now < r[3] * 1000 + WINDOW_MS);
  const api = Object.freeze({start:START,end:END,windowMs:WINDOW_MS,regions:Object.freeze(REGIONS.map(r=>Object.freeze([...r]))),activeAt:(now)=>activeAt(now).map(r=>[...r])});
  if (typeof module === "object" && module.exports) { module.exports = api; return; }

  const doc = root.document;
  if (!doc || root.PCSNewYear2027 || Date.now() >= END) return;
  root.PCSNewYear2027 = api;
  const motion = root.matchMedia?.("(prefers-reduced-motion: reduce)");
  // All four are visible together, independent of the surrounding UI language.
  const greeting = [
    "2027 新年快樂",
    "Happy New Year 2027",
    "2027 あけましておめでとう",
    "2027 새해 복 많이 받으세요"
  ].join("\n");
  const colors = ["#ffe398","#ff9a78","#9edfff","#e6c0ff","#fff7cb"];
  let canvas = null, ctx = null, badge = null, host = null;
  let timer = 0, raf = 0, stopped = false;
  let lastScheduleSecond = -1, active = [];

  function hide() {
    if (canvas) canvas.style.display = "none";
    if (badge) badge.style.display = "none";
  }
  function schedule(ms) {
    if (!stopped && !doc.hidden && !timer && !raf) timer = root.setTimeout(() => {timer=0;tick();},ms);
  }
  function stop() {
    stopped = true;
    if (timer) root.clearTimeout(timer);
    if (raf) root.cancelAnimationFrame(raf);
    timer = raf = 0;
    canvas?.remove(); badge?.remove();
    doc.removeEventListener("visibilitychange", visibility);
  }
  function mount(target) {
    if (host === target && canvas?.isConnected && badge?.isConnected) return;
    canvas?.remove(); badge?.remove();
    host = target;
    canvas = doc.createElement("canvas");
    canvas.id = "pcs-new-year-fireworks";
    canvas.setAttribute("aria-hidden","true");
    Object.assign(canvas.style,{position:"absolute",inset:"0",width:"100%",height:"100%",zIndex:"5",pointerEvents:"none",display:"none"});
    ctx = canvas.getContext("2d");
    badge = doc.createElement("div");
    badge.id = "pcs-new-year-greeting";
    badge.textContent = greeting;
    Object.assign(badge.style,{position:"absolute",left:"10px",bottom:"30px",maxWidth:"calc(100% - 20px)",padding:"8px 11px",border:"1px solid rgba(255,227,152,.35)",borderRadius:"8px",background:"rgba(2,7,18,.89)",color:"#ffe398",font:"650 12px system-ui,sans-serif",lineHeight:"1.55",whiteSpace:"pre-line",boxShadow:"0 0 12px rgba(0,0,0,.4)",zIndex:"6",pointerEvents:"none",display:"none"});
    host.append(canvas,badge);
  }
  function earthView() {
    if (doc.querySelector("#pcs-intro") || doc.hidden) return null;
    if (!root.PCSEarthRenderOwnership?.isActive?.() || root.PCSEarthRenderOwnership.debug?.().activeCelestialTargetId !== "earth") return null;
    const viewer = root.PCSEarthLayerRuntime?.viewerProvider?.();
    const C = root.Cesium;
    const target = doc.querySelector("#cesium-globe");
    if (!C || !viewer || viewer.isDestroyed?.() || !target || !target.isConnected) return null;
    const scene = viewer.scene;
    if (!scene || (C.SceneMode && scene.mode !== C.SceneMode.SCENE3D)) return null;
    const bounds = target.getBoundingClientRect();
    if (bounds.width < 40 || bounds.height < 40 || bounds.bottom <= 0 || bounds.top >= root.innerHeight) return null;
    return {target,C,scene};
  }
  function paintBurst(x,y,elapsed,seed,still,scale) {
    // Brighter, larger bursts, with a continuously visible center; never a
    // fullscreen flash. The projected reference point remains the center.
    const phase = ((elapsed / 2400 + seed * .173 + .16) % 1);
    if (still) {
      ctx.fillStyle = "#ffe398";
      ctx.beginPath(); ctx.arc(x,y,Math.max(3,4*scale),0,Math.PI*2); ctx.fill(); return;
    }
    const grow = Math.min(1,phase/.49);
    const alpha = Math.max(.16,Math.min(1,(1-phase)*1.3));
    const radius = (30 + seed % 10)*scale*grow + 3;
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let k=0;k<24;k++) {
      const a=k*Math.PI*2/24 + seed*.31;
      const d=radius*(.64+((k*7)%9)/20), dx=Math.cos(a),dy=Math.sin(a);
      const c=colors[(k+seed)%colors.length];
      ctx.strokeStyle=c;ctx.fillStyle=c;ctx.shadowColor=c;
      ctx.shadowBlur=6*scale;ctx.lineWidth=Math.max(1.2,1.9*scale);ctx.lineCap="round";
      ctx.beginPath();
      ctx.moveTo(x+dx*d*.25,y+dy*d*.25);
      ctx.lineTo(x+dx*d,y+dy*d+grow*4);
      ctx.stroke();
      ctx.beginPath();ctx.arc(x+dx*d,y+dy*d+grow*4,Math.max(1,1.25*scale),0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=Math.min(1,alpha+.25);
    ctx.shadowColor="#ffcf66";ctx.shadowBlur=9*scale;ctx.fillStyle="#fff3c8";
    ctx.beginPath();ctx.arc(x,y,Math.max(1.8,3*scale),0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  function draw(view, now) {
    const {target,C,scene}=view;
    mount(target);
    if (!ctx) return;
    const w=target.clientWidth,h=target.clientHeight,dpr=Math.min(root.devicePixelRatio||1,2);
    if (!w||!h) return;
    const pw=Math.max(1,Math.round(w*dpr)),ph=Math.max(1,Math.round(h*dpr));
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    canvas.style.display=active.length?"block":"none";
    badge.style.display="block";
    if (!active.length) return;
    const occluder=new C.EllipsoidalOccluder(C.Ellipsoid.WGS84,scene.camera.positionWC);
    const transform=C.SceneTransforms.worldToWindowCoordinates||C.SceneTransforms.wgs84ToWindowCoordinates;
    if (!transform) return;
    const sx=w/(scene.canvas.clientWidth||w),sy=h/(scene.canvas.clientHeight||h);
    const occupied=new Set();
    const still=Boolean(motion?.matches);
    const scale=Math.min(1.1,Math.max(.66,w/604));
    const cellSize=Math.max(25,38*scale);
    // Reference points in different regions may project into the same pixels.
    // Coalesce clusters on zoom-out to keep the celebration small and readable.
    for (const [zone,lat,lon,start] of active) {
      const point=C.Cartesian3.fromDegrees(lon,lat,1000);
      if (!occluder.isPointVisible(point)) continue;
      const p=transform.call(C.SceneTransforms,scene,point);
      if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;
      const x=p.x*sx,y=p.y*sy;
      if(x<0||y<0||x>w||y>h)continue;
      const cell=Math.floor(x/cellSize)+":"+Math.floor(y/cellSize);
      if(occupied.has(cell))continue;
      occupied.add(cell);
      const seed=[...zone].reduce((a,c)=>a+c.charCodeAt(0),0);
      paintBurst(x,y,now-start*1000,seed,still,scale);
    }
  }
  function tick() {
    if (stopped) return;
    const now=Date.now();
    if (now>=END) {stop();return;}
    if (doc.hidden || now<START) {hide();schedule(Math.min(1000,Math.max(50,START-now)));return;}
    const second=Math.floor(now/1000);
    if(second!==lastScheduleSecond){lastScheduleSecond=second;active=activeAt(now);}
    let view;
    try {view=earthView();if(view)draw(view,now);else hide();}
    catch(error){hide();view=null;}
    if(view&&active.length&&!motion?.matches) raf=root.requestAnimationFrame(()=>{raf=0;tick();});
    else schedule(250);
  }
  function visibility() {
    if (doc.hidden) {
      if(timer)root.clearTimeout(timer);
      if(raf)root.cancelAnimationFrame(raf);
      timer=raf=0; hide();
    } else if (!stopped) tick();
  }
  doc.addEventListener("visibilitychange",visibility);
  tick();
})(typeof window === "object" ? window : globalThis);
