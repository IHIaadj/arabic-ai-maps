(() => {
  const controls = Object.fromEntries(['country', 'year', 'type', 'search', 'sort', 'count', 'results']
    .map(key => [key, document.getElementById('work-' + key)]));
  const countries = {
    Algeria: 'الْجَزَائِرُ', Canada: 'كَنَدَا', China: 'الصِّينُ', Egypt: 'مِصْرُ',
    Finland: 'فِنْلَنْدَا', France: 'فَرَنْسَا', Germany: 'أَلْمَانْيَا', Greece: 'الْيُونَانُ',
    Jordan: 'الْأُرْدُنُّ', Kuwait: 'الْكُوَيْتُ', Lebanon: 'لُبْنَانُ', Morocco: 'الْمَغْرِبُ',
    Qatar: 'قَطَرُ', 'Saudi Arabia': 'السَّعُودِيَّةُ', Sudan: 'السُّودَانُ',
    Sweden: 'السُّوِيدُ', Tunisia: 'تُونِسُ', Türkiye: 'تُرْكِيَا',
    'United Arab Emirates': 'الْإِمَارَاتُ', 'United States': 'الْوِلَايَاتُ الْمُتَّحِدَةُ',
    unknown: 'غَيْرُ مُحَدَّدٍ',
  };
  const types = {
    Decoder: 'مُفَكِّكُ تَرْمِيزٍ', 'Embedding model': 'نَمُوذَجُ تَضْمِينٍ',
    Encoder: 'مُرَمِّزٌ', 'Encoder + encoder–decoder': 'مُرَمِّزٌ وَمُرَمِّزٌ–مُفَكِّكٌ',
    'Encoder–decoder': 'مُرَمِّزٌ–مُفَكِّكٌ', 'Hybrid decoder': 'مُفَكِّكٌ هَجِينٌ',
    'Statistical LM': 'نَمُوذَجٌ لُغَوِيٌّ إِحْصَائِيٌّ',
    'Tokenizer study': 'دِرَاسَةُ تَجْزِئَةٍ',
  };

  const normalize = text => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  const records = catalogueRecords.map(record => {
    const affiliations = record.selected_institutions_and_countries.split(';')
      .filter(part => part.includes('@'))
      .map(part => [part.slice(0, part.lastIndexOf('@')), part.slice(part.lastIndexOf('@') + 1)]);
    const locations = [...new Set(affiliations.map(([, country]) => country))];
    const countryKeys = locations.length ? locations : ['unknown'];
    const searchable = normalize([
      record.work_or_release, record.year, record.language_focus, record.architecture,
      types[record.architecture], ...affiliations.flat(), ...countryKeys.map(key => countries[key]),
    ].join(' '));
    return {record, affiliations, countryKeys, searchable};
  });

  function populate(select, values, describe, defaultLabel) {
    select.add(new Option(defaultLabel, ''));
    for (const value of values) select.add(new Option(describe(value), value));
  }

  const countryKeys = [...new Set(records.flatMap(entry => entry.countryKeys))];
  populate(controls.country, countryKeys.sort((a, b) => countries[a].localeCompare(countries[b], 'ar')),
    key => countries[key], 'كُلُّ الْبُلْدَانِ');
  populate(controls.year, [...new Set(records.map(entry => entry.record.year))].sort((a, b) => b - a),
    value => value, 'كُلُّ السَّنَوَاتِ');
  populate(controls.type, [...new Set(records.map(entry => entry.record.architecture))].sort(),
    key => types[key], 'كُلُّ الْأَنْوَاعِ');

  function sourceLink(url, label) {
    const link = document.createElement('a');
    const parsed = new URL(url);
    if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error('Invalid source URL');
    link.href = parsed.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = label + ' ↗';
    return link;
  }

  function workRow({record, affiliations, countryKeys}) {
    const item = document.createElement('li');
    const main = document.createElement('div');
    const title = document.createElement('h2');
    const name = document.createElement('bdi');
    name.textContent = record.work_or_release;
    title.append(name);
    const metadata = document.createElement('p');
    metadata.textContent = [record.year, types[record.architecture], ...countryKeys.map(key => countries[key])].join(' · ');
    main.append(title, metadata);
    if (affiliations.length) {
      const institutions = document.createElement('p');
      institutions.dir = 'auto';
      institutions.textContent = [...new Set(affiliations.map(([name]) => name))].join(' · ');
      main.append(institutions);
    }
    const links = document.createElement('div');
    links.className = 'work-links';
    links.append(sourceLink(record.primary_source, 'الْمَصْدَرُ'));
    if (record.artifact && record.artifact !== record.primary_source) {
      links.append(sourceLink(record.artifact, 'الْمَوْرِدُ'));
    }
    item.append(main, links);
    return item;
  }

  function render() {
    const query = normalize(controls.search.value.trim());
    const results = records.filter(({record, countryKeys, searchable}) =>
      (!controls.country.value || countryKeys.includes(controls.country.value)) &&
      (!controls.year.value || record.year === controls.year.value) &&
      (!controls.type.value || record.architecture === controls.type.value) &&
      searchable.includes(query));
    results.sort((a, b) => {
      const alphabetical = () => a.record.work_or_release.localeCompare(b.record.work_or_release);
      if (controls.sort.value === 'name') return alphabetical();
      const years = a.record.year - b.record.year;
      return (controls.sort.value === 'oldest' ? years : -years) || alphabetical();
    });
    controls.count.textContent = results.length
      ? 'الْأَعْمَالُ الْمَعْرُوضَةُ: ' + results.length + ' مِنْ ' + records.length
      : 'لَا تُوجَدُ أَعْمَالٌ تُطَابِقُ الْبَحْثَ.';
    controls.results.replaceChildren(...results.map(workRow));
  }

  controls.search.addEventListener('input', render);
  for (const key of ['country', 'year', 'type', 'sort']) controls[key].addEventListener('change', render);
  document.getElementById('clear-filters').addEventListener('click', () => {
    for (const key of ['country', 'year', 'type', 'search']) controls[key].value = '';
    render();
  });
  render();
})();
