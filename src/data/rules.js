// 风险体检规则库（演示版，需由指导教师/律师复核后再用于正式项目）
// 免责声明：本规则库仅提供合同与项目风险提示，不构成法律意见。

export const riskRules = [
  {
    id: 'R01',
    category: '屋顶与权属',
    question: '屋顶产权/使用权是否清晰，且不存在抵押、共有、查封等权利限制？',
    hint: '若存在抵押、共有或权属不清，后续合同履行和项目转让都可能受影响。',
    severity: 'high',
    evidence: '产权证/不动产权证、抵押合同、共有人同意书',
    scope: 'all'
  },
  {
    id: 'R02',
    category: '屋顶与权属',
    question: '屋顶租赁期限是否覆盖项目主要收益期（建议不少于 20 年）？',
    hint: '租期短于项目回收期，可能导致设备无法继续使用或被迫迁移。',
    severity: 'high',
    evidence: '屋顶租赁合同、续租/优先承租条款',
    scope: 'all'
  },
  {
    id: 'R03',
    category: '屋顶与权属',
    question: '是否已取得屋顶业主/共有人的书面同意或授权？',
    hint: '公司名下屋顶通常还需要股东会/董事会或授权代表的同意文件。',
    severity: 'high',
    evidence: '业主授权书、公司决议（如适用）',
    scope: 'all'
  },
  {
    id: 'R04',
    category: '屋顶与权属',
    question: '屋顶荷载、防水、结构安全是否已经确认？',
    hint: '光伏/储能设备增加荷载，施工和运维也可能影响防水。',
    severity: 'medium',
    evidence: '结构鉴定报告、防水方案、施工方案',
    scope: 'all'
  },
  {
    id: 'R05',
    category: '合同与责任',
    question: 'EMC 合同是否明确计量方式、结算周期和电价折扣？',
    hint: '计量点、抄表方式、结算周期和电价调整是收益争议的高发条款。',
    severity: 'high',
    evidence: 'EMC 计量与结算条款、电价调整机制',
    scope: 'all'
  },
  {
    id: 'R06',
    category: '合同与责任',
    question: 'EMC 合同是否约定最低发电量/最低用电量/保底安排？',
    hint: '保底安排直接影响投资回收，需明确未达标时的补偿或调整方式。',
    severity: 'medium',
    evidence: '保底发电量/最低用电量条款',
    scope: 'all'
  },
  {
    id: 'R07',
    category: '合同与责任',
    question: '是否约定提前终止、设备回购和期末资产移交？',
    hint: '项目提前终止或合作期满时，设备归属和补偿方式必须事先写清。',
    severity: 'high',
    evidence: '终止/回购/移交条款',
    scope: 'all'
  },
  {
    id: 'R08',
    category: '合同与责任',
    question: '是否约定保险、安全责任和第三方责任？',
    hint: '火灾、漏水、结构损坏、第三方人身/财产损害是常见风险。',
    severity: 'high',
    evidence: '保险单、安全责任条款',
    scope: 'all'
  },
  {
    id: 'R09',
    category: '储能安排',
    question: '共享储能合同是否约定容量、服务费、调用权和优先级？',
    hint: '共享储能涉及多方，容量和调用权不清会导致收益分配争议。',
    severity: 'high',
    evidence: '共享储能服务合同、容量租赁/调用条款',
    scope: 'shared'
  },
  {
    id: 'R10',
    category: '储能安排',
    question: '共享储能合同是否约定收益分配、计量、违约和退出机制？',
    hint: '收益分配公式、计量点、违约处理和退出安排是核心条款。',
    severity: 'high',
    evidence: '收益分配/计量/违约/退出条款',
    scope: 'shared'
  },
  {
    id: 'R11',
    category: '储能安排',
    question: '自建储能是否明确设备采购、安装、运维、安全和保险责任？',
    hint: '设备质量、安装质量、运维责任和安全事故的责任划分要写清。',
    severity: 'high',
    evidence: '设备采购/安装/运维/安全协议',
    scope: 'self'
  },
  {
    id: 'R12',
    category: '储能安排',
    question: '自建储能是否明确效率、衰减、性能保证和违约？',
    hint: '储能实际循环次数、衰减和效率直接影响收益，需有性能保证。',
    severity: 'medium',
    evidence: '性能保证/衰减/违约条款',
    scope: 'self'
  },
  {
    id: 'R13',
    category: '并网与合规',
    question: '是否约定并网、限电/弃光、补贴和绿证归属？',
    hint: '并网条件、限电风险和补贴/绿证归属会影响项目现金流。',
    severity: 'medium',
    evidence: '并网协议、限电/补贴/绿证条款',
    scope: 'all'
  },
  {
    id: 'R14',
    category: '并网与合规',
    question: '是否约定数据/合同保密和个人信息处理？',
    hint: '用电数据、合同文本和客户信息可能涉及商业秘密和个人信息。',
    severity: 'medium',
    evidence: '保密条款、数据使用/留存/删除约定',
    scope: 'all'
  },
  {
    id: 'R15',
    category: '并网与合规',
    question: '是否约定绿证/碳收益归属，并避免重复计算？',
    hint: '同一度电的环境权益不能重复出售或重复计算。',
    severity: 'medium',
    evidence: '绿证/碳资产归属条款',
    scope: 'all'
  },
  {
    id: 'R16',
    category: '并网与合规',
    question: '是否约定政策/电价变化时的调整机制？',
    hint: '新能源入市、机制电价和分时电价变化会影响项目收益。',
    severity: 'medium',
    evidence: '价格调整/政策变化条款',
    scope: 'all'
  },
  {
    id: 'R17',
    category: '争议与文件',
    question: '是否约定争议解决方式、管辖和通知送达？',
    hint: '明确协商/调解/仲裁/诉讼、管辖法院或仲裁机构和送达地址。',
    severity: 'medium',
    evidence: '争议解决条款、通知送达条款',
    scope: 'all'
  },
  {
    id: 'R18',
    category: '争议与文件',
    question: '是否约定责任上限/免责范围？',
    hint: '明确赔偿上限、间接损失排除和免责情形，避免责任无限扩大。',
    severity: 'medium',
    evidence: '责任上限/免责条款',
    scope: 'all'
  },
  {
    id: 'R19',
    category: '争议与文件',
    question: '是否完成签约主体、资质和授权文件的核验？',
    hint: '签约主体是否存续、是否有权签署、是否具备相应资质需要核实。',
    severity: 'medium',
    evidence: '营业执照、授权文件、资质证书',
    scope: 'all'
  },
  {
    id: 'R20',
    category: '争议与文件',
    question: '是否约定不可抗力/情势变更？',
    hint: '自然灾害、政策变化等情形下的通知、证明和后果处理。',
    severity: 'low',
    evidence: '不可抗力/情势变更条款',
    scope: 'all'
  },
  {
    id: 'R21',
    category: '争议与文件',
    question: '是否约定合同/项目转让和控制权变更？',
    hint: '项目转让、公司控制权变更可能影响合同履行和对方权益。',
    severity: 'low',
    evidence: '转让/控制权变更条款',
    scope: 'all'
  }
];

export const signLabels = {
  yes: '是',
  no: '否',
  unsure: '不确定'
};

export const severityMeta = {
  high: { label: '高', weight: 3, color: 'danger' },
  medium: { label: '中', weight: 2, color: 'warn' },
  low: { label: '低', weight: 1, color: 'ok' }
};
