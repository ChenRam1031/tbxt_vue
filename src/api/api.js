import requestUtil from '../utils/requestutil'

// 登录接口 (使用你原来可行的版本)
export function login(medicalCode, password) {
    return requestUtil.post(`/hospital/login?medicalCode=${medicalCode}&password=${password}`)
}

// ✅ 修正：获取医院基础信息，改回手动拼接 URL
export function getInfo(medicalCode) {
    return requestUtil.get(`/hospital/info?medicalCode=${medicalCode}`)
}

// ✅ 修正：获取医院科室树形结构，改回手动拼接 URL
export function getHospitalDepartmentInfo(hospitalCode) {
    return requestUtil.get(`/hospital/department/tree?hospitalCode=${hospitalCode}`)
}

// 更新医院基本信息
export function updateHospitalBasicInfo(params) {
    // 使用 URLSearchParams 自动拼接，避免手动处理特殊字符
    const queryString = new URLSearchParams(params).toString();
    return requestUtil.post(`/hospital/update-basic-info?${queryString}`);
}

// 提交科室床位信息 (JSON格式)，这个是正确的，保持不变
export function submitDepartmentBeds(data) {
    return requestUtil.postJson('/hospital/department/beds', data)
}

// ✅ 修正：获取医师列表，改回手动拼接 URL
export function getDoctorListByMedins(medinsCode) {
    return requestUtil.get(`/doctor/list-by-medins?medinsCode=${medinsCode}`)
}

// 1. 修改：更新医师科室信息 -> 改为提交变更申请
export function updateDoctorDepartment(medicalCode, uuid, mainDept, subDept) {
    return requestUtil.post(`/doctor/save-draft?medicalCode=${medicalCode}&uuid=${uuid}&mainDept=${mainDept}&subDept=${subDept}`)
}

// 2. 新增：获取医师审批列表 (用于 Audit.vue)
export function getDoctorAuditList(medicalCode, status) {
    return requestUtil.get(`/doctor/audit-list?medicalCode=${medicalCode}&status=${status}`)
}

// 填报人：提交模块进入审核流程
export function submitModule(medicalCode, moduleType) {
    return requestUtil.post(`/hospital/submit/module?medicalCode=${medicalCode}&moduleType=${moduleType}`)
}

// 🚨 关键接口：审批人审批
export function auditModule(approverCode, medicalCode, moduleType, action, opinion) {
    const op = opinion || '';

    // ✅ 将 approverCode 也拼接到 URL 中
    const url = `/hospital/audit/module?approverCode=${approverCode}&medicalCode=${medicalCode}&moduleType=${moduleType}&action=${action}&opinion=${op}`;

    // Header 保持不变
    return requestUtil.post(url, null, {
        headers: {
            'X-Admin-Key': 'WJDC_ADMIN_SECRET_2024'
        }
    });
}

// ✅ 修正：获取待审批列表，改回手动拼接 URL
export function getPendingList(approverCode) {
    return requestUtil.get(`/hospital/pending-list?approverCode=${approverCode}`)
}

// 导出所有需要的函数
export default {
    login,
    getInfo,
    getHospitalDepartmentInfo,
    updateHospitalBasicInfo,
    submitDepartmentBeds,
    getDoctorListByMedins,
    updateDoctorDepartment,
    submitModule,
    auditModule,
    getPendingList
}