// 示例项目与示例回答：仅用于演示，不代表真实企业数据。
export const sampleProject = {
  name: '示例项目：某制造园区 1 MW 屋顶光伏 + 共享储能',
  region: '江苏 · 苏州',
  stage: '已签约',
  role: '工商业业主',
  storageType: 'shared',
  annualLoad: 5000000,
  pvCapacity: 1000
};

export const sampleAnswers = {
  R01: 'no',
  R02: 'yes',
  R03: 'unsure',
  R04: 'yes',
  R05: 'unsure',
  R06: 'no',
  R07: 'unsure',
  R08: 'no',
  R09: 'no',
  R10: 'unsure',
  R13: 'unsure',
  R14: 'yes',
  R15: 'unsure',
  R16: 'yes',
  R17: 'yes',
  R18: 'unsure',
  R19: 'yes',
  R20: 'yes',
  R21: 'unsure'
};

export const defaultProject = {
  name: '',
  region: '',
  stage: '考虑中',
  role: '工商业业主',
  storageType: 'shared',
  annualLoad: '',
  pvCapacity: ''
};

export const defaultEconomicsInput = {
  pvCapacity: 1000,
  pvHours: 1100,
  selfRatio: 0.7,
  retailPrice: 0.75,
  exportPrice: 0.35,
  pvCapexPerW: 3.5,
  pvOmRate: 0.005,
  life: 25,
  discountRate: 0.06,
  storagePower: 500,
  storageCapacity: 1000,
  storageCapexPerKwh: 900,
  storageOmRate: 0.01,
  cycles: 300,
  efficiency: 0.88,
  sharedFee: 0.15
};
