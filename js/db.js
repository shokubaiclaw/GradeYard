/**
 * GradeYard IndexedDB Persistence Layer (GradeYardDB, Version 2)
 * v1.1 adds discrete yard item counting (item_counts) & civil/sitework unit_catalog
 * alongside the 6 core Phase-1 stores.
 */

export const DB_NAME = 'GradeYardDB';
export const DB_VERSION = 2;

export const DEFAULT_MATERIALS = [
  {
    key: 'crushed_stone_57',
    label: '#57 Crushed Stone',
    density_lbs_yd3: 2800,
    unit_price: 42.0,
    price_unit: 'ton',
    swell_pct: 15
  },
  {
    key: 'crusher_run_cr6',
    label: 'CR-6 Crusher Run',
    density_lbs_yd3: 3000,
    unit_price: 34.0,
    price_unit: 'ton',
    swell_pct: 10
  },
  {
    key: 'riprap_class1',
    label: 'Class I Granite Riprap',
    density_lbs_yd3: 2600,
    unit_price: 58.0,
    price_unit: 'ton',
    swell_pct: 15
  },
  {
    key: 'pea_gravel',
    label: 'Pea Gravel',
    density_lbs_yd3: 2700,
    unit_price: 48.0,
    price_unit: 'ton',
    swell_pct: 12
  },
  {
    key: 'masonry_sand',
    label: 'Masonry Sand',
    density_lbs_yd3: 2700,
    unit_price: 38.0,
    price_unit: 'ton',
    swell_pct: 15
  },
  {
    key: 'topsoil_screened',
    label: 'Screened Topsoil',
    density_lbs_yd3: 2200,
    unit_price: 32.0,
    price_unit: 'yd3',
    swell_pct: 20
  },
  {
    key: 'mulch_hardwood',
    label: 'Hardwood Mulch',
    density_lbs_yd3: 800,
    unit_price: 28.0,
    price_unit: 'yd3',
    swell_pct: 10
  },
  {
    key: 'fill_dirt_bank',
    label: 'Bank Fill Dirt',
    density_lbs_yd3: 2500,
    unit_price: 18.0,
    price_unit: 'yd3',
    swell_pct: 20
  }
];

export const DEFAULT_UNIT_ITEMS = [
  {
    key: 'rcp_15_8ft',
    label: '15" RCP Concrete Pipe (8 ft)',
    unit_type: 'joint',
    unit_length_ft: 8,
    unit_price: 210.0
  },
  {
    key: 'rcp_18_8ft',
    label: '18" RCP Concrete Pipe (8 ft)',
    unit_type: 'joint',
    unit_length_ft: 8,
    unit_price: 265.0
  },
  {
    key: 'rcp_24_8ft',
    label: '24" RCP Concrete Pipe (8 ft)',
    unit_type: 'joint',
    unit_length_ft: 8,
    unit_price: 360.0
  },
  {
    key: 'manhole_cone',
    label: 'Precast Manhole Cone / Riser',
    unit_type: 'ea',
    unit_length_ft: 0,
    unit_price: 485.0
  },
  {
    key: 'hdpe_corr_12',
    label: '12" Corrugated HDPE Pipe (20 ft)',
    unit_type: 'stick',
    unit_length_ft: 20,
    unit_price: 195.0
  },
  {
    key: 'pvc_sch40_2_sweep',
    label: '2" Sch 40 PVC Conduit Sweep',
    unit_type: 'ea',
    unit_length_ft: 0,
    unit_price: 24.0
  },
  {
    key: 'hdpe_power_2_red',
    label: '2" HDPE Power Conduit (Red Stripe)',
    unit_type: 'stick',
    unit_length_ft: 20,
    unit_price: 48.0
  },
  {
    key: 'steel_tpost_6ft',
    label: '6-ft Steel T-Post (Silt Fence)',
    unit_type: 'ea',
    unit_length_ft: 0,
    unit_price: 7.5
  },
  {
    key: 'u_channel_post',
    label: 'Galvanized U-Channel Post',
    unit_type: 'ea',
    unit_length_ft: 0,
    unit_price: 18.0
  }
];

export const DEFAULT_LOGO_BASE64 = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAUEBAQEAwUEBAQGBQUGCA0ICAcHCBALDAkNExAUExIQEhIUFx0ZFBYcFhISGiMaHB4fISEhFBkkJyQgJh0gISD/2wBDAQUGBggHCA8ICA8gFRIVICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICD/wAARCAEAAQADASIAAhEBAxEB/8QAHAAAAAcBAQAAAAAAAAAAAAAAAAECAwQGBwUI/8QARxAAAgEDAgQEAgcFBgQFBAMAAQIDBAURACEGEjFBBxNRYRQiMkJScYGxwQgVI5HRM0NioeHwJFNykhYngqKyFzTi8SaD0v/EABoBAAIDAQEAAAAAAAAAAAAAAAABAgMEBQb/xAAwEQACAgEDAgUCBQQDAAAAAAAAAQIRAxIhMQRBEyIyUWFxoQUUgZHwQsHR8SOx4f/aAAwDAQACEQMRAD8A8cbTj0l/+X+umuh0NPf24wdpf/n/AK6AGdDQIIODoaABoaGi0AHoaLR6ABoaGpMUSRRCoqBkH6Ef2/c+356AFogdEkmUGQ/QBOPM+/8A3vqLIztIzSZ5u+dCSR5ZC7nLHTwxUgKxxN0DH6/sff30gI+pFOOdWWX+xG5b7J9vf20mKAuzc55ET6bEfR/19tCWUOBHGvJEv0V/U++nyAdTzAqigCLGUx0Pv9+mNPxSAKY5AWjJ6Dqp9RpMsTREbhlbdWHRhoSAa0NKxotOhWFoaPQxooB9StQoRyBKNlY/W9j/AF0wQVYqwII2IOixqSpFSojcgTDZWJ+l7H+uo8DI2ho2VkYqwIYbEHtpOmAehoaLQAehotDQANHotDQANP4EAyf7U9vs/wCujwKcZO8x6D7H+umCcnJ3OkAWj0Wj0wHs+eMHaXsftf66Zxg4IwdDTw/jjDHEvY/a9j76QDOhoEEHBBBHUaLTAPQ0NSYYUjjFTUDKH6CdDIf6e+gA4YkjiFTULlT9CP7Z/ppmWR5pDJIcsfwA9ho5ZZJpDI5yT/ID0HtpGNNL3EFp6CAykksEjXd3PQD9T7aVBAZmJLBI0GXc9FH9fQaVNKHAiiUpCn0V7k+p99H0AdeRasCEEoy/Q5j9P/q/xe/4aiFSrFSCCDggjpowNS1xVgI5AqBsrn6/sff0P4HS4AhYOnoG38lxzRuRkdwfUe+klCrFWUgg4IPUHS4R/Hj/AOsfnptAJngaF+UkMpzyuOjaaxqb5gjnmilXnhZzzL3Bz1HodNT05hKsDzxvujjo39D6jQgI+PbRY05jRcumA3jT0UIKmWUlYlOPdj6D/e2lxQKUM0xKwqcbdXP2R/vbTcsrSsCQFUDCqOij0Gk3YDpZK08rBY5uiNnYjspP66iMrIxVgVYHBB6jR41NjU18ZjYYnjXaQ9GHox/I/hpNUMgaGlOjI5R1KspwQeo0jQANHotHoAGpGBSjJ3nPQfY/1/LQAFKAzbznoPse59/y1HJJOTuTpAAnJJO5PfQ0NDTAGi0NDQAehotDQBIGKkBWOJhsrH63sff30yVKsVIII2IPbRDXSgjjniWWqGGziPLY87HY/wBfw0uAGIYY0iFTUjMf1E6GQ/09T+GmpZZJ5TI536YGwA9APTRzvLJOxmGGHy8uMcuOwHbSNSXuIGNPQU5lY5YIijLueij9fu0cEBmY/MERRl3PRR/vt30uaUOohiUpAhyFPVj9o+/5aACmlDqIolKQochT1J+0ff8ALTWNGBo8aklQBY0MaVjSkRnkWNELuxwFUZJ+4aYiQvLWKI5GAqBsjnYSf4T7+h/A6ZiQrVRqykMJACD231ZbPwDxLekEsNEtLTkkGWrcRDY4Py/SOD7av9v8K6BEE99ulRVSwoXzRoIw2FyAS4JJGPQasjgyS9K2KpZ4R5ZjU4HxMuTj52/M66UVpvMNu+Mms1c1skODKYHCE46hsYyB316FsPDljt8MNRbLPTpNLEHNQYueTmKgk8z5wd+2NSOLpSvD8DrIysawAPzbjMR3z11q/JNRuTM35xOVRR5hnp/KKsjiSJ90cdD7exHcaOGBShnnJWBTjbq5+yPf37a1ers1FXRSyV9vjkWQAmaPEbk9jle/uQeuqzdOCq2YwS2qpSqErGOCkI5ZFAKjGfok5b1Gep1mngnE0xzRkUqaVpnBICqowqL0Ueg00QNTK231tukEddSyU7HpzrgN9x6H8NNQwPPIUXCgDmZ26IPU6paou5Goad53KqQqqOZnboo9TpU8qFBTwArCDnfq5+0f0HbTk0q+WKenBEKnJJ6yH7R/QdtRiNR+WBIVlrEEUrBahRiOQ7B/8LfofwOoboyOyOpVlOCCNwdK1KDLVoIpSFnUYSQn6Q+y36H8NLgZB1JCikUMwzUHcKf7v3Pv7dtOcgoRzSDNV9VD/de59/QdtQiSWJYkk9SdIAEkkknJPU6GhoaYA0NFo9ABaGj0WgA9DQ1Lgp0WL4qqB8nOFUbGU+g9vU6ACggRYhU1IPldFQbGQ+g9vU6blleeTncjpgADAUdgB6aE00k8vO+OmAoGAo7Ae2kDTS7iJiFatRFKwWcbJITs/wDhb9D/AD0mKlkeVo2/heX/AGjOMcg9/wCnfSaenaZyAQqKMu7dEHqf6d9Tnnjq4xSBjHy48t3P9oQMfP8Aoe3T30uOBkWaVWUQwgrCpyAerH7R9/y00BpRjZJDG6lGBwQRuDq+0nDdspTzvTNV4OOabJH/AGjA/nnV+PG5+kqnkUOSjU9PPVTCClhknlPRI1LN/IastJwLe5gslb5NuibG875Y59FXJ/njV/xFSW6HkFNSoJGIVAqD6KEZ9vb/AC1Oetpqt2+BgmqUQKVaFcoDjJPO2FG49dta49NH+pmWXUS/pRwbX4dWWKVzW1M1xKhGxvAgDKGwQMknf1A1ebZQUlpApqC3U1Htv5MXIW+9vpH8TriUlTXNOTFUUFNzlIhhjO3MqBSMKQuds9T11PW3LUPUx1ldVV6Rsg8syeSgDIpwVjxnckZJPbWyEYR9MTJOUpepnSmu9so6mp+KucQmNXLzI0nmSnEhxsuW/wAu2lRXia40bvbbPNNDKjBamdlpo2DAjmHNl269l7actohoJIY6eCKnAmUZhiVdgwxkjc7jvpiC4W6lt0U1fcKemJLMrTSKnN87djq7fhsp25SBS0l+FLBS1l7jpoo41Tlt1N82FGPpy59Oy653ENjt0VBDWiWuet+J5DVy1sjOB5ZOME8vX/DrrJeI6mESWyguNyVsESwQFYz/AP2Pyr+IJ1yeIKm9Pa4firZRQxipJ5BW80obkOx+XkAwftddQnp0+5OGvVvsVsx3F/NMFTDURh1j+ceVISwY4yoK4HL6DUmOqFG1vWrhkpOSpJ5pB8mCyEHnGV7HvpuGugo4pvjUlopHkRleZCExyuCQwyv1h304knxKedHMrJIQOZHzkDvkapSvuXt1yiDvPEobEkL4yrYYEemOnt01yLhw5aaijqREz0RiZDy06go7MSMsCe2NgCNdh6WBrhypzUxEbyM9OeQsVRmGRjB3Aztrj3G5Naolp5h8QKshmbo6FTn7mzze2oTjF+pEoSkvSyo13DVxo1MkYWqixnmiPzY9eU7/AMs64rKVYqylWGxBGCNaHTVkNXMPIkyqsGAcEFN9tcHjJ+e9gnr855j1Yc5wfz1jyY4xVxZsx5HJ0ysEbakhRQqskgBqiMqhGfLHqff0H4nTiAUJWV1VqnZljYZEY9WHr6D8TpqojWRWqoSSpOZFJyUJ9T3B7HWRl4QZawCOZsT/AFJWP0v8LH8jqG6MjsjqVZTgg9QdGfQ6lK61aCGZgs6jEch+t/hb9DpcAQtFpciNG5R1KspwQeoOk6Bg08EEUYklGWbdU9fc+2noqcxQGpkQOwAKxnsPtEemoru0jl3bmZtyTpcgJ0NDUmCCMR/E1ORCDhVGxkPoPb1OmAqnp4xH8VVZEIOFUbGU+g9vU6annkqJfMkwMDCqBgKOwA9NCad6iTnfAAHKqr0Ueg9tNjQkJgGpFNTtPIVBCqo5mduiD1OiggaeTlUhVA5mduij1On5ZlMYp4AVgU536yH7R/QdtP4AE0ylBT04KwKc79XP2m/p20yBoAaUBqSVAPPMJYQkv9ogwsh7j7J/Q6tVs4qqq+7U9AsYpYpCUIi6kYOfmOo/DvBFx4rtFdVWmaN6mjZc0jjledTsfKJP8RxtmMDm3GM9NcetpK7hTiiqopxEa221Dwv9ZCykqfvGjHmUZaYv6kZ49UbaL5ehNbOHUuNsKJP54VjKnmNgpnILZ327aplzm4lkjpai5wVzx1kZlp2kDckqL1ZOxAwc46d9O0nENVXVMcN3krDbwSzpRqudhvgEYB36nOAdb9DU2mweGQu1BBRVFnoSKmltk8vnzh250erVwq4ySDykld8EEAah1vXrE4qK5JdN0rmnq7GQ8IcU2e2cOPBWzzLVmoZhHEMHkIUdTtvg6lVXiFNBPNJRUCBWKHmnkychAu4GAfo566zmmt1Xca6Kjt9LLU1EzcscMSl2Y9gAOutwbwCtlDaFN04hrYrsIVaSmahaNVcgn5dmZwMY2XfrtsNTyfiCwpRmyEej8RuSQXDsxv1ggudzq6mTzWf+DDOYYwFbA2TDH8W1Y7dbLPRTPPSUFJThVYgCnDl2A+iScnf3Osw/f9ZwDSRcOV1rWeoh5mWbzD5UqliQykDPf2ORvjVx4bqa++2iCuqru1NHUhm8mlhRSu5AHO/MT064GNdXDmhkiq3dHOy4p4272Rb7RUSrZacrAsnNSx80jnIX5Qdh2G34ar3E9bb3oaaiFypzUicyPGJlL8vIRnAPrtpUliskFKrTU81dFGBGi1dTJIDj0BIXGB9nTPEMdvi4cgp4LdSRRNVYKfCR4xydNhvvrTLVpKIqOor6SzjPKxGMA5OSw749dOw2u3ySU8qo9PLPUMJJqdjG2OZR226Z6g6ixW+liWapp/iKUqyIqQTcqjZiTyNkdhnXCrOLZ7TdBQlVqIqaQS8zEI55sMQcbdu2NZ5SSVyNEYt7ROpdquW00ktesvxCKOQrMoBAYFcBlx0z3XVfo4Y+P+JrTZaQzwZdzIyx+Y4XYkIo+kdiBnA33IGSGb9xFbLnYWpYA61Lcow24OCD1B1bfBeD568w1ht7yECrrEA81IFGRDETsHlfbPYLn01i6jLfli9jVhx1u+TXKC2r4fR0VqtdleGaZR8sc/mVLuWAOZRKF5gp5iAAMDbYan+LHhnU3Hgugulyvtmp7zK4lo1qYijZPyledFK75UnIC84zsSdW230ccKI/kJA0NqiqqWGEljGJpijSB23L4UlpeoDbHJB1mPEfilxRYpzUJLW1VFSSRr+7M88JkBYDnTGwBQ7Z6AZycnWI1Hmq9We7WG8VFrvlDPRV8LESRTqVbOeu/UHsRsdQY5HhkDoRnoQRkEdwfUa13xf8VJPEKkoYaqnipp4GAFJFHhKVVByBzZZWJO4BwcdNhrID01NbiFzxI0ZnpxiPPzJ1MZ/Ueh1EOpCSPC4dDg9CCMgj0Pto5okZDPAPk+smcmM/099LgAB1qkEUrASqMJIe4+yf0OgsS0aiWoXMp+hEe3u39O/3aCotMollUNIRlIyP/cf0HfQ8wVY5J2/jfVkP1vY/odRYxgTzCfz+c+YTkse+pPkR1KmoiPlRr/ar15Pu9QdMpTsXcS5iSP6bEdPb79Bqlg6+TmNI/ogfmfUnR9ABDEgTz58iIHZR1c+g/U6RNM878zYAAwqjYKPQaKSVpW5mwMDAA6Aeg0jQAenqeB55OVcAAZZm6KPU6TDC08nIuBtksdgo9TqcGglgNFASnzZV2OPOP+L09v8AP107oQzLKnIKenyIQcknYyH1P6DtpHKfTGNtOUqUwrY0r5JaeANiRo05nUeykjf8db1xbLS1ngxU1NDHT1/JHBG7TR5roafIaGaWVQBJlg2OYZCsBtuNU5MyxOMWuS2GNzTa7GMcPcO3Xie6C32mFHkA5pJJZViihXOOZ3YgKN+536DW7cQ+DnDVgoI7ZV2q4QV1RCHgr/jVmSY7bpyjywTkfKTuTgH1r/h3xrxWvh1V8LcNcPU1bFHNG1XNLHEPJ+YlZFZsDmHXcN0ztrXOHuIbzxDbLhJxJUvcEo4p5aeqYI3mGBWy8a8vLjPImMYPOQeuuV1nU5ozpbJfJtwYYONvcp/h3BXTcTVXh7foo7jW04MVDDMGp4oA6keaIwByyg8ifiCc9dUDhfwm4m8QeJ77LWTR0q26aVqxXlHxD8pwVRD1PbLEDV0v9cnD/ipS3ulDxyBY4oQrH5GJWSLkyciNuQgKd0YMnQDT/G9Ha+KeKLhxDbrpd7faLpGKqWKgpS8kFYeUNG3TGSM7HfOs8M7hJyTrUufZ9y+WLUlHsjRKzhu22/wtorXwvWwVkdPGi1FAGp55YgwwCXjBVsnBIb1ySMaqPh9ZKK5NxN4e3Dy2WuhqLfTEAZjkVFlRRsCpDcw5SAR013+Dbatt5HY8jXmYUcMMhU8jSMFcEr8rMIxJJJy5VMYzk6zvibiR6DxMNWlyNOtVGKijrkYB5CpJhkZvrOEDR5+thM76x49UtUf1/YvaSVDXCnEXAfh9wnPbLpYmXiWodYHr6aqeOaNg2GSQ7lEJXPyAZGM576zU8TQeIdg+BmpIaWptSNJERO9QYlVHzzTSfMSQrAt2DZ+rvS4uG+L7kz3JKC1PPfpvippRAjPTgfQlw+wJUlhuoHON9WlreLDYobLA0FNFVFY62t8wMDGz802ZRtI7IrAqmUjTnLMSQNW5JrI9XfuQjBQ2/YxjxwoIGanrIIm5oZRDJIIlRkYqD5cgUAFsYKuB8wyDkgE8Lh3jmyWrhOktk4napiQhwiAD6RbGSfu1auPlHFd3MdDMlBSVCP50tWSqU9PTueWWQDJyEwoGCx+UY31lPEfCUlpttDfKCujutkuDSRU9dFE8YMkeOeNlbdWGQe4III749B+H5/Dgl3OT1mLXLfg2OkuV/uNJA1PS0VPFNGGXz53kYKfmGVRcDbtnUC+0t2iokkqLxSui1HL5SULBeYoTksXydhjR2q92um4do1qbhTwTLSxD55VBxyDoD1Ood1vtpqqBY/jFb+OJOfDAfRx9LGO/rr013G2zhJNSpI54nqkpmWQQSRsyvmGXlYEBhurgdc+uqbVWn9/+I0NsDtSiqlijaSUbovKOZtuuwJ99XFpqWqSMQ1EbYBb5HGc9Nu2qTda+qouNGuUDsaiKVJFZupOBrH1HpNWH1Gq8f8QVPAnFdv4QstFQycEeREnwLQI4rRsJWmbHMZS2TzZyMqVwMaj8K2anoOK71w9Szt8NQ1dUw3+aUiMiBCfXb/264dBFBxt4oUTSzhrNZIFrbjVfV8uJVMhH3lVjX1JGpfAFwm4n4xulY1ULZG9bJcpZzGZC8jZEUIVdzsXwNskjptrnmw2Gr47kuENJxDb6M1JtKvR1kAU8stFMoyhx0KqVZT35DjcEa51XbOJqn92ca8HV6SVNSUSQBlZKog7JMp+jMMjfdZBhhud+DNUSWBje+HLRdbSYgksVXLL/AMTcYXl5JOaEfIqqzIyx4O2QScjFv4cuNuolt/FdOAtLX1oprnbof/t5G5efnjX6u/MeX0Y4xjSGed/Ejh7ie2cTyXbiGnOLgxEc4GzMgAKHYYcDBIwM5yNjqk69IeMVylr/AA5El0QMJqhWt8p3dxG/ICx75RiM9fl99ecTqa4EIOn4j8GBO+8rD5Iz0we7e3t30ShYVEkihnO6Ien3n+mmHZnYu7FmJySe+k9wF1KecGq4izBj84JyUJ/Meh01DD5mWZuSJfpP6e3ufbTtMHWQyBgka/TYjIwe2O+fTSqnEsQenHLTp1j7oT3Prn1/DS+BgeZKpRASY+X+zJPX2b39/wBNQ2VkYqwwQcEHRd9PhhOgSQ4kGyue/sf66XAEfTsELzSciY6ZJJwFHcn20IIXnk5EA9STsFHck9hp6WZFj+GpifKzln6GQ+v3eg0ACWVBH8PT5EWcsx2Mh9T7eg00OukjrpS6mkIkO3xCBXP8YbK/2h6H39DrV/B7j9LFUzWi80i3O3yqYZqObcT0z4WSLfuCFZfQg6yMdNdeo4c4ko7LHxJLaK2mt4lSNK5oiqc5HMo5uxIGR92qM+KOSGmRbjm4O0b9b/D7gGmttXeKKev8iqrgsVFzGWQq28VOqqRzuVKk7jAYAkDObFWSrPJR2W1NBUSYjaop4JxIfJjcMsUkiARxQ8wGVTIJGS32qNwLZ6u+2i13Hi3iCHhm2KknLJPzGaoVzh5Y0A6lBygnbr269KroOIIv3hbOE56qSx2pTUz/ABKfDK3OG8uSXO8hAwfmOwxgAba85kXnanK2jsQqlpWxR+NLrFWVdXXXCR64UM5hT4dzF50jSyMhzjIAIdh33A9da3YuOrfwxwGttqaKCuq6mVWEcgAhkqGLc7zHqRn5uUbBQvUtrgU3hPab34V1FaeIqOy187w1LVdZNL5FQqFg3KrLlmGSQ0exyRgDB0KC/wDCvAySSUdvouKqqRWWW4XtCsGWOSIoSdlyO+ScDftqWXw5xUFvTFFu2ywXS92u7U8Vzhqpo4JoWpJrrUsPiqpcZlho6ddo1YYTmACopI3JYnFOIbxJWUdXd56ReakkgovKaLAhR+eRgoIyNgEB64z660GqjivtTN4hVM1O9EtclMWjElMHLYZ3YKwcLzEgIp6KemdXfiziHw5bha0Xe5cMS3q4zp5MVRcJnpqeqjjc+WXR5Gd0Ukhef0wCQNPFOMGnV/zgU06pdzg2d+OOM6egaw8PvcbYqNVRNURkUk9TgNJPMx+V1j5gqJvkgAA4xri3PiiS33Jqm+fHXa/LDzyC4kLEWB+WOOEbsoIzhuVflxyAa4948U7tepZqFqyRYYGCi3UMjU8KgdguRkDp7dsddW3hd+GbxwjcqKe0qOJZ5GmplRWkaIggpGCRnBAK/j3znSd41cojvU+TI6K81HE9dxNRq7yVVXa5njz9KaVZFnk/mFfA9hpHE/GNRceAOGuFYSottJB56IiAKkmSG6dWz1J3399cSpS58E8emqpAYqugqRUQFhsyZ5l27gg4P4jUvjazUFBfEuFnHLZ7xTrcaNP+Ur554v8A0OGX7gNdqGOGuPtyv5/O5zZ5JaXfPDL3ZpYobTRCCnhhfyIiCkKqT8oJJIGSevX111bncX/cMNRLJMSKwfKsjYyIyACCenTVXtlJVvbKPmuUiN5CleSmXAHKPrM/p3xqbXRyG1rO10r5ZfP5PKaKHl+gd8cvXHv016dPyVRwGvNdkGV4AlTJNTwTOxQCSRFYjCscHI37/jqiX2EG81CpCseeU8iDbdR0GrkInCS/8ecnEnI9OCD9XYq3udMcIw0kvjRYYrm0b0xr4GckEKQACMg+4GdZM20TVi9Q7xN//BOCYeAab5LzcxHW32QfSQdYqXPooPMw7sT6DTHhhd7VRXGutd5pXqKKsMTSouRzqpOVJG465BG+QNcfiKG83zxLvcdRDLPdZ7hMJIyDzAhyN/QADqdgNen+AvA3h6zeG9RxDxOBV0rIZKmQ7K7DbbvyIendm39NYexrJhrfDWlgWrHFVyr7ZUQhBZK4ebLE/MDzCoOH8sEA8obcj8NZRxGv7kv1bSUdYaeinnhr4QwPIjM2C2CB0HN2/nnXHv8AS2mOaqHDdVcFp0yf4kxVYx6kknl/nnUSw0cXHnDn/h628s/EVqqA9OIVw1zhLZaI/acEllJ6/MD9XURkrxljva8N8J1lbA9Pb62NmpIm6rAihYc+mV5mI9SSeu2PKQu+AT2B16e/aWkSLw84Gt86KtwgjjiqAOiOkTBlH3FhrzBqS4IsQxLMWYkk9SdGkfOSWPKi/Sb0/wBdDGTucDudB3LAKBhB0H6/fpjETSc+EUcsa/RX9T76RHI0T8ynfoQehHofbQbSD10gHZY0ZfOh+h9Ze6H+nvpjS0kaJ+ZT7EdiPQ6VIilTLF9DuvdT/T31EY7NMixfDUpPl9XfGDIf0HoNRhpfw8//ACZP+06PyJh/dP8A9p0IBI0tdF5cg6xsPwOlAEdjqQhSkKQzLzAHJGcZ9tejOAPEW0UnCs1gip7P5pojJMaqmRqeMghkjVOTmkfmOOeRyM57AZ85dtJWSeNJI45XRJBh1VsBh1wfXWbqcCzR0tl2LJ4bsv3EXiPU3StlnzNNUSNiWaRhuAdguNgPTbbWheGXEUcFTHQV09QLReStNX00oy/lvsGw31cnORt92qh4OcLcLXHiKku3GdcqWxKgwpTKpZ5XChiTt03AA3yTntvfuP8AjfhGfxNsP7utaWymoapIQqx8rGItytz/AHZJ33yNcjqIwv8AL44s34pSa8Sb2K74n0nEXh9cb7wsiNPBPIknxBQc3k4BiZSBzAdcjOM/drPaukvlXxJbltUVVVXCppY3NPhpGBxgqQe3sfXW/wDjFcl4l4Wst7tUkhv1Jb1o5vJzzc6SEZ98gN/PT/hHxFw/wfwvPe6W0SXbieeljqKismPO6Fh8wBOy8pKgDtnJ66hi6lQxa6t8f7JTxuUqK7wNbDT8YU/DPGlonp4LioiuFvYkBUYELMvcFSc77j3yNZ7x/wAC8VUfFlbw9BTT1bWyUQLSxDLco2SRVG7ArynI6Z99WWPxQ/f/AIyQ3WsganZBNFyjAGRG2Ac7sSQNzjftqZ47XmPiy4RcRWASyCURI0kQPNlUCnpv3X/LSxPJjzR1KtX7Dmozg6d0VS3eGnFXG/HMVvsUJatpoIhW1CHKxzhRzgMDgsOhOcA9TrT+EKau4D8Z7RZrysFTX0k4EssR5o5oypJ3+0PbbO/bfrcNeIv7i4JloeDrTTwSsqJDLGPlljGRzH35w2QTuxydYzaPEOoufiVTV10LKj+cjzSOWcs0bqp9B8xGwGhvLnUlW0UC0we75Nd/aM4KpKjxBRaaejoJKtBPBUVL+VF8xYNGzY+XLrkE7Avg4B1iPGb0NFZOHOFqa5U9yqLRTTfFVFM3NEHllL+WjfWCjAz0JzjbWpeKd4ufijYoKi10zSy0cMcDRKfnJzzH+ZG3vtrAa21Vtoq6mguNLJS1cJ5ZYZRhkbGcEeu+tv4enOK1P0t7fz6mTqfJ25XJfqGrjktlIUWo5ViTAFPIwLYAOMDB09UTVb0O9FcJMTgqxpJVUjkIxuPcbaTTSynh6N1lMx8lAqhySpCD5QM9emw7aAyvDb5lZjJVK6uzHGAhGPbG/wCWvXRvSjz7rUc6Kr8maXCushQqyNEwwCMAbjbVTu07i8Sz07mOSNlZSuxVgBq7fFu8MgLSOxkTJViC2FI/nqqVsK1nEghklYCaSKNpMcxAOATjO+Pv7az5/TuX4fVsaRwh4lcU8V3GOyXeqh8iKDnkkSFFlqSuFjWSQDmZQSDgkj5deq/EOrpLB4U11pq6nEcEPNyc2xSNcIPuLZY+pB150tPhVTcGy1NXc7vIs7IUj8ynaEzDZgqRnLk7DJ6b+gyeb4t+INdcbDLb6nzkrLgVMxlQxlvZVO4jUfKM9SWPfXONg74fnhq+8QxwcVW5qmyKAIaSOby3dj1mP23zvjsMAatHiP4b0vBclPx1wNO9dbKljA5h2mXPWNwMHm67jBIyp6g68xW+7XC1TrJTTEKDkxtujfgdekLPxNc7ZwdXR3CZK1JyD5EwJAZEVwRk/VBwc79N9tAyi+JfEt64y4Fsd3lhSot9LVPAasHDqxQciug2XIDcuMD5So+jk5LrSOHuKqA8ZX2yXuH4ywXmVo5YYzy5+YEOuOjgjmX/ABDfqdSoPCKrprpN++bgn7sMhSllo3V5atdisgXfkXlZW+bc9AOpEkyLRlZ0g9Nda/2Ws4evtTaa4DzYDs6/RkQjKuvsQQf8u2uUemmAhtIOlkH0Oi8uQ9EY/gdIY2dGjsjcyn2IPQ+2leRMf7p/+06HkTf8l/8AtOosYp5KmNyjySKwOCCx0XnTH+9f/uOlo6zxiGZgGUYSQ9vY+35aaZHjco4KsNiDoQCvMc9XY/idKBJ7500NOLqQhYO2lYB0kdNdC0XGK03WGvmoIK9YjkQzjmQn1I747A7Zx10N0rQJWdrgSHiO5cX26yWCGeqlqJQfIjGeUEjMn+HAAPN7DV+8YqSz1FNPWzNi900yxyzQ48ieX+/Vf/V8wx0POOmNKqP2jL+KKaGgtlLSVM0ZietjiVKl0J3VpQObHbbGO2NZdFxLK/Ef76uNFHcFVi8dLOSYlOML8vQgenfvnprleFlyZllcdNfc3KcIY3C7v7F98MLtfuJOKrdwuURlkdXeRmKEqrAknO2e+ds60Tg6xVsdz4r4yuQa28HrL5AQbNXOw5Wihz1OACWO2VB7HVHh8eqyGumq0s0KPMFV+VVw4VgQDtuOux2JxtgY1y+M/Gy/8YUZoTTxUdN5bxxwQDkig5z8xRR9YjILHfBIGNY59NmnkemGlNU9zQs8FBJyuir8eJa4uM6qWySOuSrzYOyT/W5SOxOCPvOtN8Lrjebxw9faqvWm+Et9KzNM2ImkblKqy9MupK/Mu/Y5Gsv4S4mThK6/vX91w11WCPLlm+YwjBDFQduY5G56dt99aNQ+Pb0ERSOxwSoYmhEU0CNEql+b5UBAU+4AJJOc7Y09XgnPGsMY3VblWDLGM3k1VfYsti4TreBfD83i+zFay+GX4CyN8rx0zMOWd2J/h/OFKjudu51g3ETUFVfq2ptcXkwSSc4TsjH6QHtzZx7a7fGniLe+N6oyVs8zczAs7uOZwNlXAACquThRsNcux1VnttYKm9257jCikpTq3KrvkYL9yoGTjucDpnWjpsM4ass+X2KMuSMqxx/c1TwGn4hv3GLBKgH9105laVh8zxgH5G+0NsjO4x11nPFtQtTxRcpw0jySPzzPIcl5CAWb8ev351rFn8beFOHYrgLPY4aKWqjeF2o4jAJ+YMA78o+qCAFAAx75OsQqqqSvqaqskJLTOzZIwcdv8sah0mOXjzyOOlUSzyXhqF2y60jsLZTxiorSY4lYcjxqN1Gd+Tp/PTs1OlPZkaGavKtPzFGePlU8py39n+Hpvqv0/ENrWmiieWVCsaxsOQ9gPf1GplRxHZpaEwx1rhjKrklDuApH5416ZThp5OI4yvgejVTzqJZ+XI5g0y/lyemi4atrXDxDFFGGkQqSebDNuoUAHA3ywwca5X79tSSfw5W5ANv4Z6//AK11OC+Mrfw94hxX6pjd6UBQFyVywKkE437E6ozSi47MtxRalui2eONbduGuOxaaWuqoKuOECRlkIKKNginsBj/LWNNLU1lS1TWTyzzN9KSVyzH7ydblxX4heHHFlNPNebQaq5SO0D3DzWeoKGVikik7BlQJt0bJz21i/lojNyNzqCQGxjI9dY4o0tkm0VVFa71S3CtokrY4G8xYJPoO4Hyc3qvNgkdwMa9D1NkuHH3hVepLSIWuFmhkkDUigfGROzM7Efa5gwONth0GvNM68y60bwx8ToOBqOqo6iOcmcMokRyPKzhlZcfWV1zg5ByQeuiSBFn8DbRwbcUnaooPP4ipWcTLUvkCFvl5ol25WGcEnJB3GNbjZuAqq210NmqVettM+Tbq8jJU4LCGTH0WHzYPRgdtxjWE3fxk4euU9JcKOxU9lukAiPxVvpxGxk+YyORjfOwKnYqSMZwRuXhR+0dwPcKSGm4iuMfD1bgLLHVZEDe6vuAPY9PfUSRl/wC0FwStDw5Q39IuWajqBSSOPrRSBioP3ODj/rOvNp6a9d/tR8fcF3PgehsvC3EFvvFRXVqTyCimEvkxxqx+YjoSzDA9jryGempIQRJ9TpPmSDpIw/E6M6QdABmab/mv/wBx0PPm/wCa/wD3HSDotRGAggkEYI7HUhHWZBFK2GGyOe3sfb8tLBFYArHFSOjH+89j7/nqKQQcEYI2OdIBZVkcq4IYbEHXSstivHENyW3WO2VFwqmGfLgQsQPU9gPc6gK4kQRyHDLsj+nsfb8tatw14iWzgngCko7NQU092qHea4PMCSzc5CIPYIAfvY6ryzlCPkVsnjipPd0iq3fw5474fp/ibvwldKan/wCf8OXj/wC5cj/PXHXh++y2x7lHZa9qGM4epFM/lqem7Yxr09aeOuJabw8k43rrGtkonUClCTOJK1m2UhQRypnueuNh31S/GC3Xe18MWe68QXOqu10ryZagyVEnkxr8pEKKCMKObBPUnpjWOHWzctEo07rk0Pp1p1J7GNWzhHiS8WurutqsNfXUNFvPUQQM6R+uSB2746d8a5fl/LjGvT/gR4i1vEN2qrBPBDRmkjM1AlKgRIIwcGNQO2/fr3znVI/aA4QoLBxhBd7ZTpSwXVPNkhjGESXJDFR2BIzj31bj6tvN4M40+xXLD5NcXZifk5OnI4cHfTo0sdSNvf210UkZRDx5XGmfhsnpqWNKH3aKAaigC7kaclTmXGNODR9Rp0I5/wAN83Q41NVMRcul7emj0VQHNlpjzEgaaMBG5OB766xAOtF8JZuFLTe7lxNxRPSMlspXNLRVCh/ipmB25SCMAdz6+uqcsljg51ZOCcpaTJkp+bcbj2060HyAY12rreJb/equ7TQQwGokLLFBEsaIvZQqgAYGoRxqyKtWxPk56QYbpqYM8oB0o4xkYwe+n0oK6WilroqKokpIjiSdYmMaH0LAYHUdT309kLkinpqJLFk7alE6QcZIBGfT002BD8nSShHTUs+mkkag0h2R1U504dKPtpBP+WgYltJPXSj10g6QBE6LQ0NRGAamDFcvKTiqGwJ/vfb/AKvz0zNCFUSxEtCxwCeqn0PvpkAlgACSemNIBXKQ3KQc9MY760fw08IOI/E6tqRbZqehoaPC1NbU5KIxGQihd2bG+OgHU6pbDzP4ZZTceXGfX2z9v3/Drq18B3fiuoZeFbVxV/4btqSPWVNQZGjCbKpY8py7bKAvXfsMnVWWUtD0On8k4JOW56z8a7dT0vg9TUq8jGCpo4flGBhSF29Bga5Xjd4ecR8d2azUnC9NTStTI3m+dUpCBnlxjmO/0Trk+IF7W5eHElBBUtUxxT0fJI7czSDzlUEkkkk5zp3jjjziu1U1JJwtUW55OeSOaCtmijwBjlYGRhnuNvTXm8WtOLjzb/sdWa8rTON4IeDnG3AviV++OJKGljoJKSWDngrI5iHOCMhTnGx31F/avWOKr4fWMDBib/566PBPibx3cbzPHxO9pjo4qdpFFHUQSvI/MoAwjEgbk59tVD9oa5m72rhyv3IJmjyfZl/rrXGU5dXF5Kv4KHFLC9JA8LYfC+58DVlXxZwbJdbhYpOeqeiqJElelY7SmMMBIEJw2MEAg74Ot2s8P7OfH9BSWS30VhkkZRFT03w5pqlfZWXDE/8AqOsR8HuBqiwUI8ULxdZ6CCKCSWloafl56yPBBMnMCBG24xgkjJ2HWV4fngK6eJlBxvw3Wx2K407StV2KbPI7MjDnpn9MkHkbcdidXZ3c5OMnt9n7FeOPlVrk7vjP4ZeG3hfwd+8LXaKurr7lKYYWq6x5UpgBklQOX5v+rm2zqm+B/A/A/FHE9ubi2/QvLPK60tmRW5p2QA5lboqnso+ljfHQ3L9oi8G8eHltctnyrkF/nGf6ayXwRm+F8aLRVnH8KKokz90LHVuGeSfSym5O/wDBCcVHKo0bv4r+D3htbeNbNfKq7U/C1krZOStpKcf2z5GDCg+gDn5z9EDcDJxqL48eHfhTw9wVR8SW+RrZXPEsFFDbWR4q8BflZgfTbLqcnO+Tvrj/ALSV1F44Es02xeG4cgPcAxsf015qmuN0rqempa2tmngpQREjsSEz1xo6WOXLGM9b2DLpg3Gj0/8As/8Ah54cXupaqvNzpeIL4tKtQbYYiaemjfb5uYYkcZ37LnbJ310z4N+GPDvjtFS3riCnhttUVnt1lkfJ8zGeWVz0jz9EHduh2G+e/s114tF/4krtgRSwpn75D/TUH9o6uev4+s1yicrI9uBDLscrK4zn8NRk8kupliUnuhpRWNTosv7QPAnh7wpxNSLY617bdrtIrvQAr8JSqzAGU7FkU5J5RkDqMDA1ofhl4KeE3EHhvUFZl4mnq5Gp6i6FTC0ciH+4zuignIO/N39B43rLhcbtVGrulZLVz8oTnlbJ5QMAa9beB9//AHL4NWaBW5fMlqZCPX+Mw/TUuq8TDgjcndkcSjObpHmfi60WzhzjG72W03J7nR0E7RJUPF5bNjqCPUdM9D126a9KcGeAHBdg4Ug8QeNLrU32mio1uBoIYBHEi4DHmBbmk5RvjKg479NebvERv/M7i4jobnU//M69j2m4UPEfhdT2SC6RtBUWpaOV4GEhhzCFJxnqCf8ALUuszzhjhT55DDjUpS+DnScPfs0cfV0D0qUJr6tsKluaamlkOM7pH8vTcnGAASTrz34v8a2aetj8P+BIFoeELLIwVImJFXNn5pGJOW36E51rHh9wPwHwLLd+HKy+rdOIa6MxTz07NTOlM3SKM9VYgZfBz0G4BzjXiz4c2fgqppLjw7X1NTbK53j8qqw0kDgBsc4wHBB2OAdt/XVfTTg82hybriyWSElC0vqaF4Wfs7UXFXDtDxdxJfybbUIZY7fQqVkcDs8jbLn/AAg/frQrJc/2cuL7HHwwbfbLbFTkqtLXQ+RLE3RiJgcls9Tzb6Pwz4iNt8NuE7eGwHpIiRn7TEa8jQxf+ZaR4+X96Fce3mkaqi8nUym5Sa08UWOMcaSS5N/8Uf2cbHw3wrdOLOGeI5kpaGE1DUdUom5l2wEkXB77ZB+/VS8D+FPDu636gn4vuiV9bUytFSWcRMYwwGzTt6HoANiepGtl8T7/APGeF/FlsDAhKJwAOwV115z8EGWLxUpahukMcsufTEbn9NSxZsuTppylLdCeOMcqVcm0+Kvg54e22/UnFlVcIOHbGeZrhTQKB57DBUQJ2ZuhAwo2O3ez0/Avg/4l8BQU9lttPRw06BUlplWOrpWI+u2Pnz75U9sY2zzx9vK3nwzo2yHMN0iwe4DRS/0/y054M3RbH4avKCFNRVHfucRIf11llLL4Ecmp2mXKMdbhRmPjNYuDuEOIKPhLhaic1FBFzV1fNKzSTyMBhSM8qgD0HfqdZZrQfGaYVHi9eJ16SR0z/wA6eMn/ADOs+Ou7gvwotu3RzsnraQWpgRaJBJKA1SwykZGyD7Te/oNGqrQqJJADVMMohG0Y+0ff0H4nUNmZ2LsxZmOST31byQHIJWjbAXnVtmQ9GHpqXLGKFDJBlpGPLzH+69v+r3/2GsiiGAc1J6n/AJf/AOX5aZhnaJjkB0bZ0PRhpcgNb5zq2cLcIX3jitdLfEkcNOB8XXztyQxKehdj1b0UZZsdNV56ZFjFSrFqZjgH62fsn399XKk8R6u0cF26wWOmWkkgaSWeYgHzZHY5b8F5VHsuq8rnp/41uTgot+Z7G9S0Vuqrg01VcFio4plmgpBC7eYyHMfmMBhVBAYquScYyMk6p3EnCfFt0laqpo+FOJIkYsqTTvBKinckrMYx9+M6yePxG4vjl8z96M/+FkBGrDS8dXzi96bh16632MzkiWulLKuPuUE59Md/565kemzYnq2+5teaE1Vss/A8ErXviCGO32WlFDTJHLPawzB3eVcR87MRj5GOw+r11yPFy5o9utNlLc0tOZJT7c5H/wDka71RxPwT4dcLrY+HKxrxWM/nTzFQDPNjHM3YKoyFXJxkk5JOsVu13rL7dZrjWvmSQ7Dso9NWYcUsmfxWtl9yM5qGPR3Z6qs9ZRXegpPNYmzVlEtNiMZ8qNofLBA9U2OP8PvrOuEvDC/8HeILXO9vS09vTzoaKcTBv3g0kbKphVckgcwJY4A6E521QODvEa68JoaRolrqA5IhkP0D6qf01yrvxnf7xxBHepqto5oHDwqmyxY6YGlDpc0JTgqp9wlmxyUZPlHoLjbhO+cW8Cm22eKOapguMU7rLMsQSIoymQsxACqcZPbI1lfhXbqxfE2WONVZqGkqxKyMCoPIYxg98swAx1zrl8UeKF94ntsFv5EoolUed5J3lb1z2Htqo0tdW22qirKCokp54jlXjOCNXdPgyxwSxypXZXlyQeRSR6W464Nv/FnA6UNojhnraaujqWilnSEmLy2VmBcgEKSCd9hvrzvc7bJaLxVWyeannkpn8tpKaQSRsfVWHUas198XOKL9YILS0i0x5eWomh2ab0z6apMeQu+reixZMUNMyHUThOVxNi8F6Gslo+JKmFGEJNND5nqwZ2IH4b/iPXXb8RvD7iXiWos1yt0dKaKkpJIKqoqapIVp2ErOC/Mc4IYYwDk5GsSs3Ed44ZuqXC0Vbwup+ZequPQjvrucYeJN+4zKU8zCjoVUZp4dgxxuT66rngyrqfEjVEo5IeDoZWCoUH1G2vQ/h1C9T4XWNoX5hF8SrhTuD57HB/AjXnYZ5MatHB3iLeeChVU1LHHVUk+W8iX6KvjZhq7rcMsuKoclfTzUJ3I7PivwlerNxbdr9XwwxUN1uMz0hE6M8qH5lflBJCkHYnuCO2rT4N8F3qK0TcW+ZytKrJaqWepMEMjjYzyH7CnYAA8zdiAdZDU32ovF/F34hMteGkDSxq/IWXO6Kd+XPTVyunjXxbU1wNnFPZ6CJVip6OCMFYY1GFUZ7AarywzSxLGkvn2JwlBTc7ND4V8M+MrL4g1HE17rbbdVmpqkyz0dWJGR2Q8uUYK2M9CAQNc3xp5k4PtkcrDzBcHOCd8eT6aqE3jdxdPYnoCIEqmOBVomHUd8D199Z3UVldXztPXVUtRI2/NIxbVOLp8ssqy5KVexOeWCg4R3s9QcNxSrwzwtyNzCnoKYyBDnlIJYg474I1ntZ4TcU0nG8V4tnwt8ojXioY0Mh86NDJzfNC4V9s/VDDWWWniK+2GoEtquU9MQfoq3yn8NXz/628RGymmaipfj87VYXcD1x0z76gunz4pPw6akT8XHNLVtRp/HMgpuH+K/iKhEE1NUIgdgpYlwQAD1Os08FrXWVvFlfWwRE09LRTmWTOAmY2UfzLKPvI1m1wutzvFU1Tcq2aqlc8xMjE76Xa7zcLJcErLfUPE6kEgHAbHrq6HSShgljvdlbzp5FKtkbxxdwrfb/wAB1NttVKKmqhrIKp42lWPESxyqzAsQCAWX33GonAcb1nhtSx07gtFUtzqDuMxIB/mDrN+LPEm98VUcNFJy0lMqjzEi2Mrdyx1C4S43uXCdVzQItRTn6ULnY6o/K5Xg0Oruy3xoLJq7Fs8WeErzFcpeMJEgW1VEVJDGxnTzHYQKj4jzzfKyEEkdx66zYKtColkAaqYZRCMiMfaPv6D8Tro3vii5366NcrlL5kuf4UX1IR2wNcJmZmLMxLE5JO5OujhjKMFGfYyZGnJuIGZnYu5LMTkk7knTsEDTMcsEjUZdz0Uf77aEEBmZiWCRoMu56KP1PtpU84dRDCpSBTkKerH1Pv8Alq0rI+noolCedNkRDYAdXPoP66eVFnXzpFIbO6jbzPu9/XUaSRpXy2wGwA6KPQaAHlq5BKSyhoiOUxfV5fT/AF0maAIomhJaFjsT1U+h9/z0xp2GSRSyRjmDjDL1BGgC/Utis89TSUn7oiVp1iVZpaiVVZ2C7kg4GSew1LuPCltoeI3sFTQUkdek0dOWjrJHjDvjA5+ncb4xpFrq5Xv9uQShVjmplwNyw5k21duIrnw5H4nTRVHDFdUV5rafNXHcuSIv8nI3JyEgD5cjO+DqzNl0T0xjapvgrxw1RtvuUOv4YoLFfKq0XW2Uk1TSMFlEFXI6jIz9IHfYjp6669VwXQ0PDVFxHPw7Tfu2sfkjZa2UupwSpdebKhgpK5641175Rte/FOtoOYCWrqIkZunKvlIWb8FDH8NWSjrbZxPcuIuGqfiG3VlFcokS2UcPmc9K0KgRZDIB1UA4J+k2qpdUoQxypbpN/T+f9E1hcpSVvbZGfWThK28R3CrpbfZrZEaSnNU7VdxmhBjBwTknG234HUm48C01Ba1uyWO21ltaQQ/GUFyepiVyM8rFXypODjI3312/D7+Dern50TsrWqdJEVgrkcwBUEggNseo66O4rR2/wxtUXCELrw9cp/NrZ6mTmqFnUDljcKoVR8pIx1KtnfUp52uo8NJVa+/yKOO8Wtt3uc2j4Atc1kor09FYYKSrZkiNXengLMpwy4Y7EHOmL1wdQWaeGOu4YhhSdPNhljrZJYp1zuUdXKsPuO3fXVvXw1R4P8MRVAUqtwqDhsb/ANpvp+vdbV4OWmy17GKaorpKuljfZ44CrDmwdwCMfeOX20Qzy1JtKnJx/wDRSxqnTdpWRovD2zRxU6VNos0FZUQieKjqLzJFUyIRkEIWwMjcAkE+moVr4Utd5qxTWvhCGY8hlZnrpkWJB1Z3LhVXcbn7uurDR1Vn41u8PDHG1gqLbxNBGKeG60mzkRqSDIh2IA37HHRumk2RnuHh/wAYcOULGW4Bo2McJJaeGM/MFxuRgSHH66iupkovUlq27bK3V/KJPFbVN1v9v7nHrOD+GaeglrY6CxXCOF1SUUN5llaMscDK5BxnbIyNFYOC7Tf7jLQ2zhOjklRPM/i3KaNcZAC5LbsSQAOpOuNDbKdS81EoCQxqZWp91ClhjnxsBnlxnvjV0pqyHh/ha1yniS32ivuFZHcX+M8wF6aMkIo5FbYnnbf1GtGebw4+zle2xTiXiT2tIqb27hOOnEs3DcMAyebnrKgcv/uyP5asT+FlIbgttWz2KW4lRItJFfWaaRSMqFUsNyDt/LTXiBBF++Ja+gkRrddITWwMgOMt/aAf+rf7nGu1xbe+F7F4i0t8qqC6V96pKSJqeCFYxA3ysqln+ltk5X2G+NU5epbUJYorzJvjuq2LMeLeSm+H7lPpeELPXQ3cU1joYmtUJqKj4ivnjZUBIPyk7kEYwN86Va+A6K72Ovu9u4dpKqKgwZ4lr5vOUcvNkJkFhjfIzsDrucMVslbb+Nq6tdfiKy2PJIAehZpCRqPZOIrlw/wbcLta2HxsF1pWQfaXy2BX8RtonmmtVRVpxVfUIwi6tunf2OHBwvw5Paq64raLd5dAsbTK1wnDfOeVOUZ+bJB6dNOWjguiu1NU10Fgoae2078ktdW3CSCniYjITnLfM3sATjfGrZcKey1XBl84lsjpFQ3gU3m0XQ0syTZdQOynm2HY5HTGufdjFefCPhxIQZKG2VMy1qL0SVieVn9idsn/AA+2ox6rX6Ulcq3XG17/AK7DeLTy+Ff3K/dOFbDaqGGslt1mr6eaQos9vu0kyAjcgjmBU4PcahWvh6y3niGC0UfD1HHNVOEgE9bNGrnBOC3NgdNTprFbbfwPR8SU9TOZK6remelESeWpQMC3MGOc4IHy/fqVwiYD4jWhqdRGfiecou6r/Dbodada8Cc1Tcb7exVT8SMd6dfc4twsvD9BUVdFLY6UVFO7wlkrJmUup+YA82/caVWcKW6ksVtvjWaieiubMtNyVsrOSuebmXOVxjG+pV2K1nFV6hRFcfF1BfG7Lh2JPsB1J11r7IkXhdwhC7BYRNUAb4zktolkrwqS83P7WCi/Pu9v8ldt/DFpvU1LR2Th34u4zME+F+IlYseUlmGCMKO5JGAMnbfXQreBrbR0VVOlHw3UT0aNLUUtNfGlmjVfpfKGw2P8JOu34ezNBcL5boGEN0uVnaOjXHL9LcKM+vyb9xqhQ2fkmneBmjqqcMrUyKTLsD5mds4C83NnHTfUHJyySjGko1+tkkqgnK22ce+UlFHaUlp7VHSSrMFaRJnfmDKTghifTXAgp2nZiWEcSbvIeij9T6DVnvswqbfyP/BRJ0B2z9Vt/c4xqsz1AkVYYl5IE+ivqfU+p0ZUlKkPG247gnqA6iGFSkCH5VPUn1PqdMqGZgqgknYAd9BVZ2CKpZicADvqSzLSqY4yGnOzOPq+w/U6qLBh5Wdwx2x0A6Ae2nCPiRkbTdx9v/X89MaVGjvIFjBLHpjTAEcbyyCONSzHoNSJJI4IzT07czEYklH1vYe356dd1dHihYeeRh3Ax5vsP976gH00uQLP/wCI4YamKqpFeGeLkKPyg4ZQMHB2O4zp1uMK2SuS41FU89fHyFJ2iTIKABSRjBIwNz6D01WhCsUQlm6uMonr7n2/PTaFS2JAeU9SOo1Nzt218EVGlRbP/HF2Fc9yW4OtwkjED1HkR8zRgAY6egAJ6kDB20xTcSR0BinthkpKuMFVmVFJAIIOPwOq6aZxJyggoRzB/q49dNty5wvT1PfSTSTSS32G1vdlzTj6709dUV9NcpI62qbmqJvh48ynOdxjG53PqeudM0/GFTRUlRQ0dZPHQ1QHxFM0aMkhGNwCNjsDkdCNtVDGjxo29l/rgVfJeqXxK4lt0K01sv1TRU0ahY44oY8KMk9x1ySc9d9QKjihK+rmrrrVV1fWzLyvUTPzMR6e2qpy6cSLzRyr/adl+193vojUXqSVg1qVNl6fxR4rko/3e/Elc1JyCLJRPNMf2PMxnHtnUGDiimoaqGttdRXUFbBtHURMAwHp7776qTx8nyk5fv7e2khd9xkaI6YppRVP4B22m29i+13iVfrxEaa83urq6UsHaBIkjSRh0ZwoHMR76izcZLX1PxF4klrZFjEUZ8pE8tB0UADoO3pqoPCVUODzI3Q/offSOTTg1CnFLYJLVyy4njarlt6W6prHlooMGmgMCYiIAUb46YABHQ4Gc6EnG1RXVHnXiomrZQORZORUIXJOPlG+5OM9M6pxXGjWMsC3RR1P6acXpaaS2/uJq9my3rxtVUjTJaqmSjhmAWRPJR/MUAjlOQdsM23TfQXjOWGia3wTSCglZZJYGiQ87jGG5iMgjAx6b+p1UAozvkD8tB4mRsN33BHQj10OVu2lf+AUdqLPHxU0UdTTwzzxUlYQ1RTgArIQQQfY5A3HXA1It3G9dY6uSt4fuFXbqiYYlC4ZJPXKnY6pvLoY30N2mmluCVU0+C71nH90u+BfLlUVsaf2cSxpHGhwRkKoA+sf5nUaDi40My1NrklpKpM8kpjVyuV5TjO2cEjPXfVUaPKeYm69CO6nQihaUnGyqMsx6KNJS0x0JKhuNy1XuXiq8S+Ja+mko7hf6qpo5QFlg8qNRIMg4JABxsP5aKm8TOJ6KmFLQX2elp40CRRJBFgAZwNx7nfrudUgNHz4Kkx9Pf79HNCYipyGRt1cdGH++2q9MK06US3u7LHUcUTV1wa61tZVyXVn8w1gIDlgMZ226DGupWeJ3FNypZaK4cQVU1LMnlyhI0R5l+y7gZI9idUhIsxmV/ljBxn7R9Bpvv0xqT0urithK1e/J3rjeaSqty08cDhvNV25js2FIP564705Yq1OGkjc4X1B9D76aRHkkVI1LMxwAO+pgmWjBiiIkdtpWzsR9kf1/wBlzk5O2EYpKkNsy0qGKJg0xGHkHRfYfqdRdPSxBQJYiWibYE9QfQ6Z1FDDRGkcIgyx088ixIYYTnP03H1vYe356DyJGhhhOc/Tf7XsPb89MaAACQcg66CKhRZ50DTsMpGeknuf976ZSNYIlqJ15i39nGeh9z7e3fUd5HkkMjsWY7k6ORgkeSSRnlYs5O5OjijaVsDAA3LHoB6nT0afFnGQJR1Y9GHv7/npErgL5MYIQHfPVj6nQIdFTEE+G5SafO5+tn7X+n/70xLE0TAZDKRlWHRhpvT0UoVTFKC0THoOqn1H+99HADQONH10qWIxMNwyturDow0hVLMFUEsdgB307AUoYkKoJJOAB31ILClBVGzOfpMPqew9/fRFhSgohBnOzOPqew9/fUbRdiJgArBttUjsP73/APL8/v1GyRo4kkklWOIFnJ2A1MnEVS3KknPUqPmYbLKfb3/PRdDI8MxiJBUPG2zoTsw/Q++nHhCPHJES8DsArdwfsn0Oou+plCXV+Z2xAxCsCPpnOwHv79tD23EIEQZ5JJCUhRiC3qfQep03JL5hAVQiLsqjt/U++lVUzyTMpwqISFUdBvqPnTQCsnT0MsfL5M+TETsRuUPqP1HfUfQ0AOzRPA/K2CCMqw6MPUaazp+GZeT4efJhJyCOqH1H6jvoxRyecVZlEYHMZfq8vr/ppWOgqVXMpZWCoo+dm+iB7+v3aXUOrwAUo5adTuvfPqfX201NMrKIYQVhU5APVj6n3/LTUbtG3Mp9iD0I9NL5ATqbSFUhY1QJpWP0e5b1X0PvpIgi8v4ohhD3Tvn0+730xLK0z8zYAGyqOij0GjkB6tD+YrZDQkfwiowvL6D0PqNRkVpHCIpLHYAd9PQThAYpVLwP9JR1B9R6HTk6imjCwtzrKM+bjHMPQenvo42GOxCIQvTU8n/FNsX7N6op7ff36ffzyCpIIII2wdDUvmFaoViBUjox/vPY+/v30cCI8UpjJ25lbZlPQjSpI1Uc8ZLRt0J6g+h02QVJBGCNiDpUchQnbmU7FT0OgBGpCIsCCaYBnO6Rnv7n29u+jSNadFlmUF23SM/mfb276YdnkdndizHck99HICxOzOxlJcOfmB7++j8glsqwMZ35z0A9/fSI4zI2MgAblj0A075yqPKVcw9were/36PoAh5By+XHkID+LH1OnBiqGCcT9j9v/X89MvHy4ZTzIeh/TSNAAIIODtoakZFSMN/b9j9v7/f89MBWLBQCWzjGN9MB6nkz/AdDJG5+iOoPqPf89Oyj4IcsZ5pHB/ijoB6D9dILCnUpGQZTszj6vsP66RFKFUxSgtCxyQOqn1HvpAM6XHG8sixxqWZtgBpbUziVY4/4nP8AQK/W05JIkEbQQMGZtpJB3/wj2/PRYAkkSnjanp2DM20ko+t/hHt+eo2SO+ixp6ONQvmzZ5Oyjq5/p76OAH1UVCiaYENnG3WX7vf3/XTQlaSqjJwoDAKo6KM9NNySPI/M22NgBsFHoNPw4nnQ5/jcw/8AXv8An+ekAxMf+Ik/6j+ekZ0uf/7iT/rP56bxqQAzoaGNOwwmV8cwRFGWc9FGgAQQtMx3CIoyznoo0ueoDosEPMsCHIBO7H1PvoppgyiGEFYVOQD1Y+p9/wAtMY0gBp6ONQnnTf2Y6AdXPoP66KNFC+ZLnkHQDqx9NJkdpG5m+4AdAPQaAFmokMvmZA25QvYD0x6aJ0VlMsX0frL9n/TTWlIzI3Mp9vv9tACdPwThFaKVeeF+q9wfUeh0h0UjzI/o91+z/ppvGmA7PCYmBDc8bbo46H+h9tNafhm5FMUg54X+kvofUeh0maExEENzxturjv8A0PtpAO5FWoVjioHRv+Z7H3/PUYjlJB2I7aGpIxVryk/8QOh/5nt9/wCejgD/2Q==";

export const DEFAULT_PROFILE = {
  id: 'profile_main',
  business_name: 'Harrison Hardscaping LLC',
  email: 'info@harrisonhardscaping.com',
  address: 'Glen Burnie, MD',
  estimator_name: 'Field Estimator',
  phone: '443-991-9896',
  license_no: '',
  logo_base64: DEFAULT_LOGO_BASE64,
  logo_cleared: false,
  truck_capacity_yd3: 15,
  min_pass_grade: 1.0,
  max_pass_grade: 2.0
};

let dbPromise = null;

export function generateId(prefix = 'gy') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function openDB() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains('jobsites')) {
        const jobs = db.createObjectStore('jobsites', { keyPath: 'id' });
        jobs.createIndex('by_name', 'name', { unique: false });
        jobs.createIndex('by_date', 'updated_at', { unique: false });
      }

      if (!db.objectStoreNames.contains('volume_scans')) {
        const scans = db.createObjectStore('volume_scans', { keyPath: 'id' });
        scans.createIndex('by_jobsite', 'jobsite_id', { unique: false });
        scans.createIndex('by_material', 'material_key', { unique: false });
      }

      if (!db.objectStoreNames.contains('slope_runs')) {
        const runs = db.createObjectStore('slope_runs', { keyPath: 'id' });
        runs.createIndex('by_jobsite', 'jobsite_id', { unique: false });
      }

      if (!db.objectStoreNames.contains('utility_pins')) {
        const pins = db.createObjectStore('utility_pins', { keyPath: 'id' });
        pins.createIndex('by_jobsite', 'jobsite_id', { unique: false });
        pins.createIndex('by_type', 'utility_type', { unique: false });
      }

      if (!db.objectStoreNames.contains('materials_catalog')) {
        db.createObjectStore('materials_catalog', { keyPath: 'key' });
      }

      if (!db.objectStoreNames.contains('contractor_profile')) {
        db.createObjectStore('contractor_profile', { keyPath: 'id' });
      }

      // v1.1 stores: Discrete yard item counts & editable unit catalog
      if (!db.objectStoreNames.contains('item_counts')) {
        const counts = db.createObjectStore('item_counts', { keyPath: 'id' });
        counts.createIndex('by_jobsite', 'jobsite_id', { unique: false });
        counts.createIndex('by_item', 'item_key', { unique: false });
      }

      if (!db.objectStoreNames.contains('unit_catalog')) {
        db.createObjectStore('unit_catalog', { keyPath: 'key' });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  return dbPromise;
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
  });
}

function reqDone(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function initDatabase() {
  const db = await openDB();

  // Seed materials_catalog if empty (or ensure Riprap exists on upgrade)
  const existingMaterials = await getAllMaterials();
  if (existingMaterials.length === 0) {
    const tx = db.transaction('materials_catalog', 'readwrite');
    const store = tx.objectStore('materials_catalog');
    for (const mat of DEFAULT_MATERIALS) {
      store.put(mat);
    }
    await txDone(tx);
  } else if (!existingMaterials.some((m) => m.key === 'riprap_class1')) {
    const riprap = DEFAULT_MATERIALS.find((m) => m.key === 'riprap_class1');
    if (riprap) await saveMaterial(riprap);
  }

  // Seed unit_catalog if empty
  const existingUnits = await getAllUnitItems();
  if (existingUnits.length === 0) {
    const tx = db.transaction('unit_catalog', 'readwrite');
    const store = tx.objectStore('unit_catalog');
    for (const item of DEFAULT_UNIT_ITEMS) {
      store.put(item);
    }
    await txDone(tx);
  }

  // Seed contractor_profile if missing, or backfill v1.3 email & default square logo on upgrade
  const profile = await getProfile();
  if (!profile) {
    await saveProfile(DEFAULT_PROFILE);
  } else {
    const needsEmail = profile.email === undefined;
    const needsDefaultLogo = !profile.logo_base64 && !profile.logo_cleared;
    const legacyName = profile.business_name === 'Harrison Arbitrage LLC';
    if (needsEmail || needsDefaultLogo || legacyName) {
      await saveProfile({
        ...profile,
        business_name: legacyName ? 'Harrison Hardscaping LLC' : profile.business_name,
        email: profile.email !== undefined ? profile.email : DEFAULT_PROFILE.email,
        phone: profile.phone || DEFAULT_PROFILE.phone,
        logo_base64: needsDefaultLogo ? DEFAULT_LOGO_BASE64 : profile.logo_base64
      });
    }
  }

  return db;
}

/* ---------- Contractor Profile ---------- */

export async function getProfile() {
  const db = await openDB();
  const tx = db.transaction('contractor_profile', 'readonly');
  const res = await reqDone(tx.objectStore('contractor_profile').get('profile_main'));
  return res || null;
}

export async function saveProfile(profile) {
  const db = await openDB();
  const tx = db.transaction('contractor_profile', 'readwrite');
  const record = { ...DEFAULT_PROFILE, ...profile, id: 'profile_main' };
  tx.objectStore('contractor_profile').put(record);
  await txDone(tx);
  return record;
}

/* ---------- Bulk Materials Catalog ---------- */

export async function getAllMaterials() {
  const db = await openDB();
  const tx = db.transaction('materials_catalog', 'readonly');
  const list = await reqDone(tx.objectStore('materials_catalog').getAll());
  return list.sort((a, b) => a.label.localeCompare(b.label));
}

export async function saveMaterial(material) {
  const db = await openDB();
  const tx = db.transaction('materials_catalog', 'readwrite');
  const key =
    material.key ||
    material.label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') ||
    generateId('mat');
  const record = {
    key,
    label: String(material.label || 'Custom Material').trim(),
    density_lbs_yd3: Math.max(100, Number(material.density_lbs_yd3) || 2500),
    unit_price: Math.max(0, Number(material.unit_price) || 0),
    price_unit: material.price_unit === 'yd3' ? 'yd3' : 'ton',
    swell_pct: Number(material.swell_pct) || 0
  };
  tx.objectStore('materials_catalog').put(record);
  await txDone(tx);
  return record;
}

export async function deleteMaterial(key) {
  const db = await openDB();
  const tx = db.transaction('materials_catalog', 'readwrite');
  tx.objectStore('materials_catalog').delete(key);
  await txDone(tx);
}

/* ---------- Discrete Yard Unit Catalog (v1.1) ---------- */

export async function getAllUnitItems() {
  const db = await openDB();
  const tx = db.transaction('unit_catalog', 'readonly');
  const list = await reqDone(tx.objectStore('unit_catalog').getAll());
  return list.sort((a, b) => a.label.localeCompare(b.label));
}

export async function saveUnitItem(item) {
  const db = await openDB();
  const tx = db.transaction('unit_catalog', 'readwrite');
  const key =
    item.key ||
    item.label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') ||
    generateId('unit');
  const record = {
    key,
    label: String(item.label || 'Custom Yard Item').trim(),
    unit_type: String(item.unit_type || 'ea').trim(),
    unit_length_ft: Math.max(0, Number(item.unit_length_ft) || 0),
    unit_price: Math.max(0, Number(item.unit_price) || 0)
  };
  tx.objectStore('unit_catalog').put(record);
  await txDone(tx);
  return record;
}

export async function deleteUnitItem(key) {
  const db = await openDB();
  const tx = db.transaction('unit_catalog', 'readwrite');
  tx.objectStore('unit_catalog').delete(key);
  await txDone(tx);
}

/* ---------- Jobsites ---------- */

export async function getAllJobsites() {
  const db = await openDB();
  const tx = db.transaction('jobsites', 'readonly');
  const list = await reqDone(tx.objectStore('jobsites').getAll());
  return list.sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
}

export async function getJobsite(id) {
  const db = await openDB();
  const tx = db.transaction('jobsites', 'readonly');
  return reqDone(tx.objectStore('jobsites').get(id));
}

export async function saveJobsite(jobsite) {
  const db = await openDB();
  const now = new Date().toISOString();
  const record = {
    id: jobsite.id || generateId('job'),
    name: String(jobsite.name || 'Untitled Jobsite').trim(),
    client_name: String(jobsite.client_name || '').trim(),
    client_phone: String(jobsite.client_phone || '').trim(),
    address: String(jobsite.address || '').trim(),
    status: jobsite.status || 'Active',
    centroid: jobsite.centroid || null,
    notes: String(jobsite.notes || ''),
    created_at: jobsite.created_at || now,
    updated_at: now
  };
  const tx = db.transaction('jobsites', 'readwrite');
  tx.objectStore('jobsites').put(record);
  await txDone(tx);
  return record;
}

export async function deleteJobsite(id) {
  const db = await openDB();
  const [scans, runs, pins, counts] = await Promise.all([
    getVolumeScansByJobsite(id),
    getSlopeRunsByJobsite(id),
    getUtilityPinsByJobsite(id),
    getItemCountsByJobsite(id)
  ]);
  const tx = db.transaction(
    ['jobsites', 'volume_scans', 'slope_runs', 'utility_pins', 'item_counts'],
    'readwrite'
  );
  tx.objectStore('jobsites').delete(id);
  for (const s of scans) tx.objectStore('volume_scans').delete(s.id);
  for (const r of runs) tx.objectStore('slope_runs').delete(r.id);
  for (const p of pins) tx.objectStore('utility_pins').delete(p.id);
  for (const c of counts) tx.objectStore('item_counts').delete(c.id);
  await txDone(tx);
}

async function touchJobsite(jobsiteId) {
  if (!jobsiteId) return;
  const job = await getJobsite(jobsiteId);
  if (job) {
    await saveJobsite(job);
  }
}

/* ---------- Volume Scans ---------- */

export async function getVolumeScansByJobsite(jobsiteId) {
  const db = await openDB();
  const tx = db.transaction('volume_scans', 'readonly');
  const idx = tx.objectStore('volume_scans').index('by_jobsite');
  const list = await reqDone(idx.getAll(jobsiteId));
  return list.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
}

export async function getAllVolumeScans() {
  const db = await openDB();
  const tx = db.transaction('volume_scans', 'readonly');
  return reqDone(tx.objectStore('volume_scans').getAll());
}

export async function saveVolumeScan(scan) {
  const db = await openDB();
  const record = {
    id: scan.id || generateId('vol'),
    jobsite_id: scan.jobsite_id,
    label: String(scan.label || 'Stockpile Scan').trim(),
    shape_type: scan.shape_type || 'cone',
    dimensions: scan.dimensions || {},
    material_key: scan.material_key || 'crushed_stone_57',
    material_label: scan.material_label || '#57 Crushed Stone',
    density_lbs_yd3: Number(scan.density_lbs_yd3) || 2800,
    swell_pct: Number(scan.swell_pct) || 0,
    raw_yd3: Number(scan.raw_yd3) || 0,
    volume_yd3: Number(scan.volume_yd3) || 0,
    tons: Number(scan.tons) || 0,
    truckloads: Number(scan.truckloads) || 0,
    cost_est: Number(scan.cost_est) || 0,
    photo_blob_id: scan.photo_blob_id || null,
    created_at: scan.created_at || new Date().toISOString()
  };
  const tx = db.transaction('volume_scans', 'readwrite');
  tx.objectStore('volume_scans').put(record);
  await txDone(tx);
  await touchJobsite(record.jobsite_id);
  return record;
}

export async function deleteVolumeScan(id, jobsiteId) {
  const db = await openDB();
  const tx = db.transaction('volume_scans', 'readwrite');
  tx.objectStore('volume_scans').delete(id);
  await txDone(tx);
  await touchJobsite(jobsiteId);
}

/* ---------- Discrete Yard Item Counts (v1.1) ---------- */

export async function getItemCountsByJobsite(jobsiteId) {
  const db = await openDB();
  const tx = db.transaction('item_counts', 'readonly');
  const idx = tx.objectStore('item_counts').index('by_jobsite');
  const list = await reqDone(idx.getAll(jobsiteId));
  return list.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
}

export async function getAllItemCounts() {
  const db = await openDB();
  const tx = db.transaction('item_counts', 'readonly');
  return reqDone(tx.objectStore('item_counts').getAll());
}

export async function saveItemCount(rec) {
  const db = await openDB();
  const count = Math.max(0, Math.round(Number(rec.count) || 0));
  const unitLen = Math.max(0, Number(rec.unit_length_ft) || 0);
  const unitPrice = Math.max(0, Number(rec.unit_price) || 0);
  const record = {
    id: rec.id || generateId('cnt'),
    jobsite_id: rec.jobsite_id,
    label: String(rec.label || rec.item_label || 'Yard Count').trim(),
    item_key: rec.item_key || 'custom',
    item_label: String(rec.item_label || 'Custom Item').trim(),
    unit_type: String(rec.unit_type || 'ea').trim(),
    unit_length_ft: unitLen,
    count,
    total_lf: Number((count * unitLen).toFixed(1)),
    unit_price: unitPrice,
    total_cost: Number((count * unitPrice).toFixed(2)),
    notes: String(rec.notes || '').trim(),
    photo_data: rec.photo_data || null,
    markers: Array.isArray(rec.markers) ? rec.markers : [],
    created_at: rec.created_at || new Date().toISOString()
  };
  const tx = db.transaction('item_counts', 'readwrite');
  tx.objectStore('item_counts').put(record);
  await txDone(tx);
  await touchJobsite(record.jobsite_id);
  return record;
}

export async function deleteItemCount(id, jobsiteId) {
  const db = await openDB();
  const tx = db.transaction('item_counts', 'readwrite');
  tx.objectStore('item_counts').delete(id);
  await txDone(tx);
  await touchJobsite(jobsiteId);
}

/* ---------- Slope Runs ---------- */

export async function getSlopeRunsByJobsite(jobsiteId) {
  const db = await openDB();
  const tx = db.transaction('slope_runs', 'readonly');
  const idx = tx.objectStore('slope_runs').index('by_jobsite');
  const list = await reqDone(idx.getAll(jobsiteId));
  return list.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
}

export async function getAllSlopeRuns() {
  const db = await openDB();
  const tx = db.transaction('slope_runs', 'readonly');
  return reqDone(tx.objectStore('slope_runs').getAll());
}

export async function saveSlopeRun(run) {
  const db = await openDB();
  const record = {
    id: run.id || generateId('slp'),
    jobsite_id: run.jobsite_id,
    label: String(run.label || 'Drainage Run').trim(),
    start_point: run.start_point || null,
    end_point: run.end_point || null,
    run_length_ft: Number(run.run_length_ft) || 0,
    avg_grade_pct: Number(run.avg_grade_pct) || 0,
    elevation_drop_ft: Number(run.elevation_drop_ft) || 0,
    status: run.status || 'PASS',
    samples: Array.isArray(run.samples) ? run.samples : [],
    created_at: run.created_at || new Date().toISOString()
  };
  const tx = db.transaction('slope_runs', 'readwrite');
  tx.objectStore('slope_runs').put(record);
  await txDone(tx);
  await touchJobsite(record.jobsite_id);
  return record;
}

export async function deleteSlopeRun(id, jobsiteId) {
  const db = await openDB();
  const tx = db.transaction('slope_runs', 'readwrite');
  tx.objectStore('slope_runs').delete(id);
  await txDone(tx);
  await touchJobsite(jobsiteId);
}

/* ---------- Utility Pins ---------- */

export async function getUtilityPinsByJobsite(jobsiteId) {
  const db = await openDB();
  const tx = db.transaction('utility_pins', 'readonly');
  const idx = tx.objectStore('utility_pins').index('by_jobsite');
  const list = await reqDone(idx.getAll(jobsiteId));
  return list.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
}

export async function getAllUtilityPins() {
  const db = await openDB();
  const tx = db.transaction('utility_pins', 'readonly');
  return reqDone(tx.objectStore('utility_pins').getAll());
}

export async function saveUtilityPin(pin) {
  const db = await openDB();
  const record = {
    id: pin.id || generateId('pin'),
    jobsite_id: pin.jobsite_id,
    utility_type: pin.utility_type || 'water',
    depth_in: Number(pin.depth_in) || 0,
    conduit_spec: String(pin.conduit_spec || '').trim(),
    coords: pin.coords || null,
    offset_ft: pin.offset_ft || null,
    notes: String(pin.notes || '').trim(),
    photo_data: pin.photo_data || null,
    created_at: pin.created_at || new Date().toISOString()
  };
  const tx = db.transaction('utility_pins', 'readwrite');
  tx.objectStore('utility_pins').put(record);
  await txDone(tx);
  await touchJobsite(record.jobsite_id);
  return record;
}

export async function deleteUtilityPin(id, jobsiteId) {
  const db = await openDB();
  const tx = db.transaction('utility_pins', 'readwrite');
  tx.objectStore('utility_pins').delete(id);
  await txDone(tx);
  await touchJobsite(jobsiteId);
}

/* ---------- Full JSON Backup, Restore & Demo Reset ---------- */

export async function exportDatabaseJSON() {
  const [
    jobsites,
    volume_scans,
    item_counts,
    slope_runs,
    utility_pins,
    materials_catalog,
    unit_catalog,
    profile
  ] = await Promise.all([
    getAllJobsites(),
    getAllVolumeScans(),
    getAllItemCounts(),
    getAllSlopeRuns(),
    getAllUtilityPins(),
    getAllMaterials(),
    getAllUnitItems(),
    getProfile()
  ]);

  return {
    app: 'GradeYard',
    schema_version: DB_VERSION,
    exported_at: new Date().toISOString(),
    data: {
      jobsites,
      volume_scans,
      item_counts,
      slope_runs,
      utility_pins,
      materials_catalog,
      unit_catalog,
      contractor_profile: profile ? [profile] : [DEFAULT_PROFILE]
    }
  };
}

export async function restoreDatabaseJSON(backup) {
  if (!backup || !backup.data || typeof backup.data !== 'object') {
    throw new Error('Invalid GradeYard backup JSON format.');
  }
  const db = await openDB();
  const storeNames = [
    'jobsites',
    'volume_scans',
    'item_counts',
    'slope_runs',
    'utility_pins',
    'materials_catalog',
    'unit_catalog',
    'contractor_profile'
  ];
  const tx = db.transaction(storeNames, 'readwrite');
  for (const name of storeNames) {
    const store = tx.objectStore(name);
    store.clear();
    const items = Array.isArray(backup.data[name]) ? backup.data[name] : [];
    for (const item of items) {
      store.put(item);
    }
  }
  await txDone(tx);
}

export async function resetDemoData() {
  const now = new Date().toISOString();
  const demoJobId = 'demo_job_driveway_01';

  const demoBackup = {
    app: 'GradeYard',
    schema_version: DB_VERSION,
    exported_at: now,
    data: {
      contractor_profile: [DEFAULT_PROFILE],
      materials_catalog: DEFAULT_MATERIALS,
      unit_catalog: DEFAULT_UNIT_ITEMS,
      jobsites: [
        {
          id: demoJobId,
          name: 'Oak Ridge Civil & Utility Yard',
          client_name: 'M. Callahan',
          client_phone: '(410) 555-0192',
          address: '412 Oak Ridge Rd, Glen Burnie, MD',
          status: 'Active',
          centroid: { lat: 39.1626, lng: -76.6247, accuracy: 11.4 },
          notes: 'Verify 1.5% swale fall; inventory RCP laydown stack, steel T-posts, and 2" Sch 40 conduit sweeps.',
          created_at: now,
          updated_at: now
        }
      ],
      volume_scans: [
        {
          id: 'demo_vol_01',
          jobsite_id: demoJobId,
          label: 'Outfall Granite Riprap Pile',
          shape_type: 'cone',
          dimensions: { d: 14, h: 4.5 },
          material_key: 'riprap_class1',
          material_label: 'Class I Granite Riprap',
          density_lbs_yd3: 2600,
          swell_pct: 15,
          raw_yd3: 8.55,
          volume_yd3: 9.84,
          tons: 12.79,
          truckloads: 1,
          cost_est: 741.82,
          photo_blob_id: null,
          created_at: now
        }
      ],
      item_counts: [
        {
          id: 'demo_cnt_01',
          jobsite_id: demoJobId,
          label: 'North Laydown RCP Stack',
          item_key: 'rcp_18_8ft',
          item_label: '18" RCP Concrete Pipe (8 ft)',
          unit_type: 'joint',
          unit_length_ft: 8,
          count: 34,
          total_lf: 272.0,
          unit_price: 265.0,
          total_cost: 9010.0,
          notes: 'Bell-and-spigot joints stacked 3 high',
          photo_data: null,
          markers: [],
          created_at: now
        },
        {
          id: 'demo_cnt_02',
          jobsite_id: demoJobId,
          label: 'Trailer Bed Electrical Sweeps',
          item_key: 'pvc_sch40_2_sweep',
          item_label: '2" Sch 40 PVC Conduit Sweep',
          unit_type: 'ea',
          unit_length_ft: 0,
          count: 6,
          total_lf: 0,
          unit_price: 24.0,
          total_cost: 144.0,
          notes: 'IPEX 2" Sch 40 rigid PVC 90-deg sweeps',
          photo_data: null,
          markers: [],
          created_at: now
        }
      ],
      slope_runs: [
        {
          id: 'demo_slp_01',
          jobsite_id: demoJobId,
          label: 'Garage Apron to Swale (35 ft)',
          start_point: { lat: 39.1626, lng: -76.6247 },
          end_point: { lat: 39.1627, lng: -76.6247 },
          run_length_ft: 35,
          avg_grade_pct: 1.65,
          elevation_drop_ft: 0.58,
          status: 'PASS',
          samples: [
            { distance_ft: 0, pitch_in_ft: 0.19, grade_pct: 1.58, timestamp: now },
            { distance_ft: 18, pitch_in_ft: 0.21, grade_pct: 1.75, timestamp: now },
            { distance_ft: 35, pitch_in_ft: 0.19, grade_pct: 1.62, timestamp: now }
          ],
          created_at: now
        }
      ],
      utility_pins: [
        {
          id: 'demo_pin_01',
          jobsite_id: demoJobId,
          utility_type: 'water',
          depth_in: 18,
          conduit_spec: '4" Perf Schedule 40 PVC',
          coords: { lat: 39.16264, lng: -76.62465, accuracy: 12.0 },
          offset_ft: { eastFt: 14, northFt: 15 },
          notes: 'Cleanout tee installed 14 ft east of driveway edge.',
          photo_data: null,
          created_at: now
        }
      ]
    }
  };

  await restoreDatabaseJSON(demoBackup);
  return demoJobId;
}
