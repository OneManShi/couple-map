const db = require('./index')

const { province: provinces, city: cities } = require('province-city-china/data')

// Province code -> short display name for ECharts map matching
const PROVINCE_MAP = {
  '110000': '北京', '120000': '天津', '130000': '河北', '140000': '山西',
  '150000': '内蒙古', '210000': '辽宁', '220000': '吉林', '230000': '黑龙江',
  '310000': '上海', '320000': '江苏', '330000': '浙江', '340000': '安徽',
  '350000': '福建', '360000': '江西', '370000': '山东', '410000': '河南',
  '420000': '湖北', '430000': '湖南', '440000': '广东', '450000': '广西',
  '460000': '海南', '500000': '重庆', '510000': '四川', '520000': '贵州',
  '530000': '云南', '540000': '西藏', '610000': '陕西', '620000': '甘肃',
  '630000': '青海', '640000': '宁夏', '650000': '新疆',
  '710000': '台湾', '810000': '香港', '820000': '澳门'
}

// Direct-controlled municipalities and special regions that have no sub-city level
// in the dataset — treat the province itself as a single city entry
const DIRECT_PROVINCE_CODES = new Set(['11', '12', '31', '50', '71', '81', '82'])

function seed () {
  const existing = db.prepare('SELECT COUNT(*) as cnt FROM cities').get()
  if (existing.cnt > 0) {
    console.log('Cities already seeded, skipping.')
    return
  }

  const insert = db.prepare(
    'INSERT INTO cities (province_code, province_name, city_name, pinyin) VALUES (?, ?, ?, ?)'
  )

  const insertMany = db.transaction((rows) => {
    for (const row of rows) insert.run(row.province_code, row.province_name, row.city_name, row.pinyin)
  })

  // Build a lookup: province code (e.g. "13") -> full province record
  const provinceByCode = {}
  for (const pv of provinces) {
    provinceByCode[pv.province] = pv
  }

  const rows = []

  // Add regular prefecture-level cities from the city array
  for (const city of cities) {
    const pv = provinceByCode[city.province]
    if (!pv) continue
    const provName = PROVINCE_MAP[pv.code] || pv.name
    rows.push({
      province_code: pv.code,
      province_name: provName,
      city_name: city.name,
      pinyin: city.pinyin || ''
    })
  }

  // For direct-controlled municipalities and special regions, insert the province itself as a city
  for (const pv of provinces) {
    if (DIRECT_PROVINCE_CODES.has(pv.province)) {
      const provName = PROVINCE_MAP[pv.code] || pv.name
      rows.push({
        province_code: pv.code,
        province_name: provName,
        city_name: provName,
        pinyin: pv.pinyin || ''
      })
    }
  }

  insertMany(rows)
  console.log(`Seeded ${rows.length} cities.`)
}

module.exports = seed
