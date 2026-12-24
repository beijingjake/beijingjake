/* Door Run: capitals of the world. The countries, their capitals and the wrong doors. run.js fetches it the first time somebody wants it.
     BJCaps.NAMES            what the ten levels are called
     BJCaps.size(level)      how many countries are in it
     BJCaps.doors(level)     eight of them, picked at random: [{ w, doors, right, how }], the same shape as every other door in the game
     BJCaps.word(text, note) an answer in English. note goes under it once the door's been tried: the country it's in, or "Used to be"

   The order comes from JetPunk's World Capitals quiz (played five million times): the ones people get right most are level 1, the ones hardly anybody gets are level 10.
   It's the 193 members of the United Nations, less the ones whose name gives the game away (Mexico City, Singapore, Tunis) and Israel, because countries don't agree on its capital.

   One line each:  country: capital: wrong, wrong, wrong, wrong, wrong
     A wrong one's a city people mix up with it: usually a bigger or more famous one in the same country, sometimes the capital next door.
     *  used to be the capital           |note  something else to say about it
   Checked December 2026: Equatorial Guinea moved its capital in January 2026, Nauru changed its name to Naoero in July 2026, and Jakarta's still Indonesia's.
   Never put these in as wrong answers, because they're capitals too in one way or another: La Paz (Bolivia), Cape Town and Bloemfontein (South Africa), Colombo (Sri Lanka),
   Putrajaya (Malaysia), Lobamba (Eswatini), Melekeok (Palau), Aden (Yemen), Nusantara (Indonesia), Sejong (South Korea) */
(function () {
  "use strict";
  if (window.BJCaps) return;
  const NAMES = ["Dead easy", "Still easy", "Warming up", "Getting trickier", "Pub quiz", "Harder than it looks", "Geography teacher", "Ambassador", "Spy", "Nobody knows these"];
  const L = [`
France: Paris: Lyon, Marseille, Nice, Bordeaux, Toulouse, Strasbourg
United Kingdom: London: Edinburgh|Scotland's, Cardiff|Wales's, Manchester, Birmingham, Liverpool
Italy: Rome: Milan, Venice, Florence*, Naples, Turin*
Germany: Berlin: Munich, Hamburg, Frankfurt, Cologne, Bonn*
Spain: Madrid: Barcelona, Seville, Valencia, Bilbao, Malaga
Russia: Moscow: St Petersburg*, Vladivostok, Kazan, Novosibirsk, Sochi
America: Washington DC: New York*, Philadelphia*, Los Angeles, Boston, Chicago, Seattle
Greece: Athens: Thessaloniki, Sparta, Patras, Heraklion, Corinth
Ireland: Dublin: Cork, Galway, Limerick, Waterford, Belfast|Northern Ireland's
Japan: Tokyo: Kyoto*, Osaka, Yokohama, Nagoya, Hiroshima, Sapporo
The Netherlands: Amsterdam: The Hague|Where the government sits, Rotterdam, Utrecht, Eindhoven, Maastricht
Portugal: Lisbon: Porto, Faro, Braga, Coimbra*, Sintra
Norway: Oslo: Bergen, Trondheim*, Stavanger, Tromso, Lillehammer
Belgium: Brussels: Antwerp, Bruges, Ghent, Liege, Leuven
Austria: Vienna: Salzburg, Graz, Innsbruck, Linz, Klagenfurt
Ukraine: Kyiv: Odesa, Lviv, Kharkiv*, Dnipro, Poltava
China: Beijing: Shanghai, Guangzhou, Nanjing*, Xi'an*, Shenzhen, Chengdu
Denmark: Copenhagen: Aarhus, Odense, Aalborg, Roskilde*, Malmo|Sweden
`, `
India: New Delhi: Mumbai, Kolkata*, Bangalore, Chennai, Hyderabad, Jaipur
Poland: Warsaw: Krakow*, Gdansk, Wroclaw, Poznan, Lodz
Hungary: Budapest: Bucharest, Debrecen, Szeged, Pecs, Miskolc
Finland: Helsinki: Turku*, Tampere, Espoo, Oulu, Rovaniemi
Czech Republic: Prague: Brno, Ostrava, Pilsen, Olomouc, Bratislava
Sweden: Stockholm: Gothenburg, Malmo, Uppsala, Lund, Linkoping
Brazil: Brasilia: Rio de Janeiro*, Sao Paulo, Salvador*, Recife, Fortaleza
South Korea: Seoul: Busan, Incheon, Daegu, Gwangju, Pyongyang
Canada: Ottawa: Toronto, Montreal, Vancouver, Quebec City, Calgary, Winnipeg
Bulgaria: Sofia: Plovdiv, Varna, Burgas, Veliko Tarnovo*, Skopje
Switzerland: Bern: Zurich, Geneva, Basel, Lausanne, Lucerne
Australia: Canberra: Sydney, Melbourne*, Perth, Brisbane, Adelaide, Wellington
Iceland: Reykjavik: Akureyri, Keflavik, Kopavogur, Torshavn|Faroe Islands, Nuuk|Greenland
Argentina: Buenos Aires: Cordoba, Rosario, Mendoza, Montevideo, Mar del Plata
Egypt: Cairo: Alexandria*, Giza, Luxor, Aswan, Port Said
Croatia: Zagreb: Split, Dubrovnik, Zadar, Rijeka, Pula
Thailand: Bangkok: Chiang Mai, Phuket, Pattaya, Ayutthaya*, Hat Yai
Romania: Bucharest: Budapest, Cluj-Napoca, Brasov, Timisoara, Constanta
`, `
Turkey: Ankara: Istanbul*, Izmir, Antalya, Bursa, Adana
Belarus: Minsk: Brest, Vitebsk, Gomel, Grodno, Vilnius
Indonesia: Jakarta: Surabaya, Bandung, Denpasar, Yogyakarta*, Medan
Peru: Lima: Cusco*, Arequipa, Trujillo, Iquitos, Quito
Albania: Tirana: Durres*, Vlore*, Shkoder, Podgorica, Skopje
Cuba: Havana: Santiago de Cuba*, Santa Clara, Trinidad, Camaguey, Cienfuegos
Iran: Tehran: Isfahan*, Shiraz*, Tabriz*, Mashhad*, Baghdad
North Korea: Pyongyang: Seoul, Hamhung, Kaesong*, Wonsan, Chongjin
Latvia: Riga: Tallinn, Vilnius, Daugavpils, Jurmala, Liepaja
United Arab Emirates: Abu Dhabi: Dubai, Sharjah, Ajman, Doha, Muscat
Iraq: Baghdad: Basra, Mosul, Erbil, Kirkuk, Tehran
Afghanistan: Kabul: Kandahar*, Herat, Mazar-i-Sharif, Jalalabad, Islamabad
Bosnia and Herzegovina: Sarajevo: Mostar, Banja Luka, Tuzla, Belgrade, Podgorica
Philippines: Manila: Cebu City, Quezon City*, Davao, Baguio, Makati
South Africa: Pretoria: Johannesburg, Durban, Stellenbosch, Soweto, Kimberley
Chile: Santiago: Valparaiso|Where Congress sits, Concepcion, Antofagasta, Punta Arenas, Buenos Aires
Estonia: Tallinn: Tartu, Narva, Riga, Vilnius, Helsinki
Serbia: Belgrade: Novi Sad, Nis, Kragujevac*, Sarajevo, Zagreb
`, `
New Zealand: Wellington: Auckland*, Christchurch, Queenstown, Dunedin, Hamilton, Canberra
Vietnam: Hanoi: Ho Chi Minh City, Da Nang, Hue*, Hoi An, Haiphong
Colombia: Bogota: Medellin, Cali, Cartagena, Barranquilla, Quito
Jamaica: Kingston: Montego Bay, Spanish Town*, Ocho Rios, Kingstown, Negril
Pakistan: Islamabad: Karachi*, Lahore, Peshawar, Rawalpindi*, Faisalabad
Slovakia: Bratislava: Kosice, Zilina, Nitra, Ljubljana, Brno|Czech Republic
Malaysia: Kuala Lumpur: George Town, Johor Bahru, Malacca, Ipoh, Kota Kinabalu
Azerbaijan: Baku: Ganja, Sumqayit, Tbilisi, Yerevan, Lankaran
Qatar: Doha: Al Rayyan, Al Wakrah, Manama, Riyadh, Dubai|United Arab Emirates
Slovenia: Ljubljana: Bratislava, Maribor, Koper, Celje, Zagreb
Malta: Valletta: Sliema, Mdina*, St Julian's, Birkirkara, Marsaxlokk
Lithuania: Vilnius: Kaunas*, Klaipeda, Siauliai, Riga, Tallinn
Lebanon: Beirut: Tripoli|Lebanon has one too, Sidon, Tyre, Zahle, Damascus
Venezuela: Caracas: Maracaibo, Valencia|Venezuela, Barquisimeto, Maracay, Bogota
Syria: Damascus: Aleppo, Homs, Latakia, Hama, Beirut
Uruguay: Montevideo: Punta del Este, Salto, Paysandu, Maldonado, Asuncion
Saudi Arabia: Riyadh: Jeddah, Mecca, Medina, Dammam, Taif
Bangladesh: Dhaka: Chittagong, Sylhet, Khulna, Rajshahi, Kolkata|India
`, `
Bolivia: Sucre: Santa Cruz, Cochabamba, Potosi, Oruro, Tarija
Mongolia: Ulaanbaatar: Erdenet, Darkhan, Kharkhorin*, Choibalsan, Astana
Kenya: Nairobi: Mombasa*, Kisumu, Nakuru, Eldoret, Kampala
North Macedonia: Skopje: Ohrid, Bitola, Tetovo, Prilep, Podgorica
Liechtenstein: Vaduz: Schaan, Balzers, Triesen, Eschen, Mauren
Nepal: Kathmandu: Pokhara, Bhaktapur, Biratnagar, Thimphu, Lalitpur
Ecuador: Quito: Guayaquil, Cuenca, Manta, Loja, Bogota
Georgia: Tbilisi: Batumi, Kutaisi*, Gori, Yerevan, Atlanta|The other Georgia's
Jordan: Amman: Aqaba, Irbid, Zarqa, Petra, Damascus
Moldova: Chisinau: Tiraspol, Balti, Cahul, Bucharest, Orhei
Cyprus: Nicosia: Limassol, Larnaca, Paphos, Famagusta, Kyrenia
Morocco: Rabat: Casablanca, Marrakesh*, Fez*, Tangier, Agadir
Kazakhstan: Astana: Almaty*, Shymkent, Karaganda, Tashkent, Aktau
Haiti: Port-au-Prince: Port of Spain, Cap-Haitien*, Jacmel, Gonaives, Santo Domingo
Montenegro: Podgorica: Kotor, Budva, Cetinje*, Niksic, Tirana
Costa Rica: San Jose: San Juan|Puerto Rico, San Salvador, Cartago*, Liberia|Costa Rica has one too, Alajuela
Armenia: Yerevan: Gyumri, Vanadzor, Tbilisi, Baku, Kapan
Ethiopia: Addis Ababa: Gondar*, Axum*, Dire Dawa, Bahir Dar, Asmara
`, `
Guyana: Georgetown: Bridgetown, Linden, New Amsterdam, Paramaribo, Kingstown
Oman: Muscat: Salalah, Nizwa, Sohar, Sur, Manama
Cambodia: Phnom Penh: Siem Reap, Battambang, Sihanoukville, Vientiane, Kampot
Yemen: Sana'a: Taiz*, Hodeidah, Mukalla, Ibb, Muscat
Ghana: Accra: Kumasi, Cape Coast*, Tamale, Tema, Lome
Uzbekistan: Tashkent: Samarkand*, Bukhara, Khiva, Namangan, Bishkek
Democratic Republic of the Congo: Kinshasa: Brazzaville, Lubumbashi, Goma, Kisangani, Bukavu
Paraguay: Asuncion: Ciudad del Este, Encarnacion, Luque, Montevideo, Sucre
Senegal: Dakar: Saint-Louis*, Touba, Thies, Banjul, Bamako
The Maldives: Malé: Addu City, Port Louis, Victoria, Moroni, Colombo|Sri Lanka
The Bahamas: Nassau: Freeport, Bridgetown, Kingston, Hamilton|Bermuda, Marsh Harbour
Dominican Republic: Santo Domingo: Punta Cana, Puerto Plata, San Juan|Puerto Rico, Port-au-Prince, Roseau
Libya: Tripoli: Benghazi*, Misrata, Tobruk, Sirte, Tunis
East Timor: Dili: Baucau, Maliana, Suai, Port Moresby, Kupang|Indonesia
Nicaragua: Managua: Granada*, Leon*, Masaya, Matagalpa, Tegucigalpa
Bahrain: Manama: Muharraq*, Riffa, Doha, Kuwait City, Managua
Laos: Vientiane: Luang Prabang*, Pakse, Savannakhet, Vang Vieng, Phnom Penh
Nigeria: Abuja: Lagos*, Kano, Ibadan, Port Harcourt, Kaduna, Accra
`, `
Sierra Leone: Freetown: Bo, Kenema, Makeni, Monrovia, Conakry
Trinidad and Tobago: Port of Spain: San Fernando, Chaguanas, Scarborough, Port-au-Prince, Port Louis
Kyrgyzstan: Bishkek: Osh, Karakol, Dushanbe, Tashkent, Almaty|Kazakhstan
Republic of the Congo: Brazzaville: Kinshasa, Pointe-Noire*, Dolisie, Libreville, Bangui
Angola: Luanda: Lobito, Benguela, Huambo, Lubango, Lusaka
Somalia: Mogadishu: Kismayo, Bosaso, Baidoa, Djibouti, Asmara
Suriname: Paramaribo: Georgetown, Cayenne|French Guiana, Nieuw Nickerie, Lelydorp, Port of Spain
Honduras: Tegucigalpa: San Pedro Sula, La Ceiba, Comayagua*, Choluteca, Managua
Bhutan: Thimphu: Paro, Punakha*, Phuntsholing, Trongsa, Kathmandu
Madagascar: Antananarivo: Toamasina, Antsirabe, Mahajanga, Fianarantsoa, Antsiranana
Turkmenistan: Ashgabat: Mary, Turkmenabat, Dashoguz, Dushanbe, Tashkent
Belize: Belmopan: Belize City*, San Ignacio, Orange Walk, Dangriga, San Pedro
Papua New Guinea: Port Moresby: Lae, Madang, Mount Hagen, Port Vila, Honiara
Barbados: Bridgetown: Speightstown, Oistins, Holetown, Georgetown, Kingstown
Sudan: Khartoum: Port Sudan|Stood in 2023 to 2026, Kassala, Wad Madani, El Obeid, Juba
Brunei: Bandar Seri Begawan: Kuala Belait, Seria, Kota Kinabalu|Malaysia, Banda Aceh|Indonesia, Bandar Lampung|Indonesia
Tajikistan: Dushanbe: Khujand, Kulob, Bishkek, Ashgabat, Samarkand|Uzbekistan
Zimbabwe: Harare: Bulawayo, Mutare, Gweru, Victoria Falls, Lusaka
`, `
Burkina Faso: Ouagadougou: Bobo-Dioulasso, Koudougou, Ouahigouya, Bamako, Niamey
Antigua and Barbuda: St John's: St George's, Codrington, Basseterre, Castries, Roseau
Fiji: Suva: Nadi, Lautoka, Levuka*, Labasa, Apia
Seychelles: Victoria: Port Louis, Moroni, Malé, Anse Boileau, Mamoudzou|Mayotte
Namibia: Windhoek: Swakopmund, Walvis Bay, Luderitz, Rundu, Gaborone
Myanmar: Naypyidaw: Yangon*, Mandalay*, Bago, Mawlamyine, Vientiane
Uganda: Kampala: Entebbe*, Jinja, Gulu, Mbarara, Kigali
Grenada: St George's: St John's, Gouyave, Grenville, Kingstown, Granada|Spain
Cameroon: Yaounde: Douala, Bamenda, Buea*, Garoua, Libreville
South Sudan: Juba: Khartoum, Malakal, Wau, Bor, Kampala
Rwanda: Kigali: Gisenyi, Butare, Musanze, Gitega, Kampala
Gabon: Libreville: Port-Gentil, Franceville, Lambarene, Freetown, Brazzaville
Liberia: Monrovia: Buchanan, Gbarnga, Harper, Freetown, Conakry
Chad: N'Djamena: Moundou, Sarh, Abeche, Niamey, Bangui
Eritrea: Asmara: Massawa*, Keren, Assab, Djibouti, Addis Ababa
Botswana: Gaborone: Francistown, Maun, Kasane, Lobatse, Windhoek
Dominica: Roseau: Portsmouth|Dominica has one too, Santo Domingo, Marigot, Castries, Basseterre
St Lucia: Castries: Soufriere*, Vieux Fort, Gros Islet, Roseau, Kingstown
`, `
Togo: Lome: Sokode, Kara, Atakpame, Accra, Porto-Novo
Zambia: Lusaka: Livingstone*, Ndola, Kitwe, Harare, Lilongwe
Mozambique: Maputo: Beira, Nampula, Matola, Quelimane, Mbabane
Benin: Porto-Novo: Cotonou|Where the government sits, Abomey, Ouidah, Parakou, Benin City|Nigeria
Cape Verde: Praia: Mindelo, Santa Maria, Assomada, Dakar, Banjul
St Vincent and the Grenadines: Kingstown: Kingston, Bridgetown, Castries, St George's, Georgetown
Samoa: Apia: Pago Pago|American Samoa, Suva, Nuku'alofa, Port Vila, Funafuti
Mali: Bamako: Timbuktu, Gao, Mopti, Segou, Ouagadougou
Guinea: Conakry: Kankan, Kindia, Nzerekore, Bissau, Port Moresby
Tanzania: Dodoma: Dar es Salaam*, Arusha, Zanzibar City, Mwanza, Moshi
Mauritius: Port Louis: Curepipe, Quatre Bornes, Mahebourg, Port Vila, Victoria
Central African Republic: Bangui: Banjul, Bimbo, Berberati, Bambari, Bangassou
St Kitts and Nevis: Basseterre: Charlestown, Sandy Point Town, Castries, Roseau, Bridgetown
Niger: Niamey: Zinder*, Agadez, Maradi, Tahoua, Abuja
Vanuatu: Port Vila: Luganville, Port Moresby, Honiara, Suva, Noumea|New Caledonia
Ivory Coast: Yamoussoukro: Abidjan*, Bouake, Grand-Bassam*, San-Pedro, Korhogo
The Gambia: Banjul: Serekunda, Brikama, Bakau, Bangui, Dakar
Malawi: Lilongwe: Blantyre, Zomba*, Mzuzu, Mangochi, Lusaka
`, `
Tuvalu: Funafuti: South Tarawa, Majuro, Yaren, Nuku'alofa, Palikir
Comoros: Moroni: Mutsamudu, Domoni, Fomboni, Mamoudzou|Mayotte, Victoria
Eswatini: Mbabane: Manzini*, Big Bend, Siteki, Nhlangano, Maseru
Mauritania: Nouakchott: Nouadhibou, Atar, Rosso, Kiffa, Dakar
Naoero (was Nauru): Yaren: Aiwo, Boe, Funafuti, Palikir, Majuro
Burundi: Gitega: Bujumbura*, Ngozi, Rumonge, Muyinga, Kigali
Lesotho: Maseru: Teyateyaneng, Mafeteng, Maputsoe, Mbabane, Gaborone
Tonga: Nuku'alofa: Neiafu, Pangai, Apia, Suva, Funafuti
Kiribati: South Tarawa: Funafuti, Majuro, Palikir, Yaren, Honiara
Solomon Islands: Honiara: Gizo, Auki, Tulagi*, Port Vila, Port Moresby
Marshall Islands: Majuro: Ebeye, Palikir, South Tarawa, Ngerulmud, Hagatna|Guam
Palau: Ngerulmud: Koror*, Airai, Palikir, Majuro, Hagatna|Guam
Micronesia: Palikir: Kolonia*, Weno, Tofol, Majuro, Koror|Palau
Equatorial Guinea: Ciudad de la Paz: Malabo|Used to be until 2026, Bata, Ebebiyin, Mongomo, Libreville
Sri Lanka: Kotte: Kandy*, Galle, Jaffna, Trincomalee, Anuradhapura*
`];
  /* capitals that turn up as wrong answers, but aren't asked about */
  const ELSE = { Tunis: "Tunisia", Bissau: "Guinea-Bissau", "Kuwait City": "Kuwait", "San Salvador": "El Salvador", Djibouti: "Djibouti" };
  const row = (s) => { const [country, capital, wrong] = s.split(/:\s*/); return { country, capital, wrong: wrong.split(/,\s*/) }; }, LEVELS = L.map(t => t.trim().split("\n").map(row));
  const HOME = new Map(Object.entries(ELSE)); LEVELS.flat().forEach(c => HOME.set(c.capital, c.country));
  const word = (text, note) => ({ key: "", zh: text, tr: "", han: [], py: "", syl: null, en: note, full: note, sen: [], v: -1, own: true, text });
  /* "Bonn*" → Bonn, Used to be.   "Atlanta|The other Georgia's" → what it says.   "Vilnius" → Lithuania.   Anything else is in the country it's asking about */
  const wrong = (s, c) => { const [t, note] = s.split("|"), was = /\*$/.test(t), city = t.replace(/\*$/, ""); return word(city, note || (was ? "Used to be" : HOME.get(city) || c.country)); };
  const HOWS = ["wall", "wall", "panda", "mud"], shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* the right answer's never behind the same door three times running */
  function door(w, others, was) { let i = Math.floor(Math.random() * 4); if (was && was.length > 1 && was[0] === i && was[1] === i) i = (i + 1 + Math.floor(Math.random() * 3)) % 4; if (was) was.unshift(i); const doors = shuffle(others); doors.splice(i, 0, w); return { w, doors, right: i, how: HOWS[Math.floor(Math.random() * 4)] }; }
  const doors = (level) => { const was = []; return shuffle(LEVELS[level - 1]).slice(0, 8).map(c => door(word(c.capital, c.country), shuffle(c.wrong).slice(0, 3).map(s => wrong(s, c)), was)); };
  window.BJCaps = { NAMES, LEVELS, word, wrong, doors, size: (level) => LEVELS[level - 1].length, again: (q) => door(q.w, q.doors.filter(x => x !== q.w)) };
})();
