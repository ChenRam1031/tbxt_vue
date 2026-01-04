<template>
  <div class="audit-container">

    <!-- 🟢 视图 A：待审批列表 -->
    <el-card class="box-card" v-if="!selectedMedicalCode" v-loading="listLoading">
      <template #header>
        <div class="header-content">
          <h2 class="welcome-title">📋 待办审批任务 ({{ pendingList.length }})</h2>
          <div>
            <el-button type="primary" link icon="Refresh" @click="fetchList">刷新列表</el-button>
            <el-button type="danger" plain icon="SwitchButton" @click="logout" round>退出登录</el-button>
          </div>
        </div>
      </template>

      <el-table :data="pendingList" style="width: 100%" empty-text="当前没有需要审批的任务" stripe border>
        <el-table-column prop="name" label="机构名称" min-width="200" />
        <el-table-column prop="medicalCode" label="医保编码" width="180" />
        <el-table-column prop="level" label="机构级别" width="120" />
        <el-table-column label="待审内容" min-width="250">
          <template #default="{ row }">
            <el-tag v-if="isPending(row.statusBasic)" effect="light" round class="task-tag" color="#ecf5ff">基础信息</el-tag>
            <el-tag v-if="isPending(row.statusBeds)" effect="light" round class="task-tag" color="#f0f9eb">科室床位</el-tag>
            <el-tag v-if="isPending(row.statusDoctors)" effect="light" round class="task-tag" color="#fdf6ec">医师信息</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" align="center">
          <template #default="{ row }">
            <el-button size="small" type="primary" @click="handleReview(row)" round>去审批</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 🔵 视图 B：审批详情 -->
    <el-card class="box-card" v-else v-loading="detailLoading">
      <template #header>
        <el-page-header @back="goBack" icon="ArrowLeft">
          <template #content>
            <span class="header-title">机构详情审批</span>
          </template>
        </el-page-header>
      </template>

      <div class="detail-container">
        <div class="info-header">
          <h3>{{ info.name }} <small>({{ info.medicalCode }})</small></h3>
        </div>

        <div class="modules-grid">
          <!-- 基础信息 -->
          <el-card v-if="isPending(info.statusBasic)" shadow="hover" class="module-audit-card">
            <template #header><span class="card-title">🏥 基础信息</span></template>
            <div class="module-content">
              <el-descriptions :column="1" border size="small">
                <el-descriptions-item label="等级">{{ info.level || '-' }}</el-descriptions-item>
                <el-descriptions-item label="地址">{{ info.address || '-' }}</el-descriptions-item>
                <el-descriptions-item label="简介">{{ info.description || '-' }}</el-descriptions-item>
                <el-descriptions-item label="资质图片" v-if="info.imageUrl">
                  <el-image style="width: 80px; height: 80px; border-radius: 6px;" :src="getImageSrc(info.imageUrl)" :preview-src-list="[getImageSrc(info.imageUrl)]" fit="cover" />
                </el-descriptions-item>
              </el-descriptions>
            </div>
            <div class="module-actions">
              <el-button type="danger" plain @click="handleReject('basic')" icon="CloseBold">退 回</el-button>
              <el-button type="success" @click="handleApprove('basic')" icon="Select">通 过</el-button>
            </div>
          </el-card>

          <!-- 床位信息 -->
          <el-card v-if="isPending(info.statusBeds)" shadow="hover" class="module-audit-card">
            <template #header><div class="card-header-flex"><span class="card-title">🛏️ 科室床位</span></div></template>
            <div class="module-content">
              <el-descriptions :column="1" border size="small">
                <el-descriptions-item label="全院开放床位">{{ info.openBeds || 0 }} 张</el-descriptions-item>
                <el-descriptions-item label="全院核定床位">{{ info.beds || 0 }} 张</el-descriptions-item>
              </el-descriptions>
            </div>
            <div class="module-actions">
              <el-button type="primary" plain @click="viewDetails('beds')" icon="View" class="full-width">查看详情并审批</el-button>
            </div>
          </el-card>

          <!-- 医师信息 -->
          <el-card v-if="isPending(info.statusDoctors)" shadow="hover" class="module-audit-card">
            <template #header><div class="card-header-flex"><span class="card-title">👨‍⚕️ 医师人员</span></div></template>
            <div class="module-content">
              <p class="description-text">申请调整该机构下所有医师的科室归属关系，请查看详情确认。</p>
            </div>
            <div class="module-actions">
              <el-button type="primary" plain @click="viewDetails('doctors')" icon="View" class="full-width">查看详情并审批</el-button>
            </div>
          </el-card>
        </div>
        <el-empty v-if="!hasPendingTasks" description="该机构当前没有待审批的模块"></el-empty>
      </div>
    </el-card>

    <!-- 科室床位详情审批对话框 -->
    <el-dialog v-model="bedDialogVisible" title="审核 - 科室床位详情" width="70%" top="5vh" destroy-on-close>
      <el-table :data="bedDetailsData" style="width: 100%" row-key="id" border default-expand-all height="60vh">
        <el-table-column prop="label" label="科室名称" />
        <el-table-column prop="openBeds" label="开放床位数" align="center" width="180" />
        <el-table-column prop="approvedBeds" label="核定床位数" align="center" width="180" />
      </el-table>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="bedDialogVisible = false">取 消</el-button>
          <el-button type="danger" @click="handleReject('beds')">退 回</el-button>
          <el-button type="success" @click="handleApprove('beds')">通 过</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 医师信息详情审批对话框 -->
    <el-dialog v-model="doctorDialogVisible" title="审核 - 医师信息详情" width="80%" top="5vh" destroy-on-close>
      <el-table :data="doctorDetailsData" style="width: 100%" border height="60vh" stripe>
        <!-- 基础信息 -->
        <el-table-column prop="doctorName" label="医师姓名" width="120" fixed />

        <!-- 旧值列 -->
        <el-table-column label="当前所属科室" min-width="200" align="center">
          <template #default="{ row }">
             <span style="color: #909399">
               {{ row.mainDeptOld || '未分配' }}
               <span v-if="row.subDeptOld">- {{ row.subDeptOld }}</span>
             </span>
          </template>
        </el-table-column>

        <!-- 箭头图标 -->
        <el-table-column width="60" align="center">
          <template #default>
            <el-icon><Right /></el-icon>
          </template>
        </el-table-column>

        <!-- 新值列 (高亮显示) -->
        <el-table-column label="申请变更为" min-width="200" align="center">
          <template #default="{ row }">
             <span style="color: #409EFF; font-weight: bold;">
               {{ row.mainDeptNew }}
               <span v-if="row.subDeptNew">- {{ row.subDeptNew }}</span>
             </span>
          </template>
        </el-table-column>

        <el-table-column prop="submitTime" label="提交时间" width="180">
          <template #default="{ row }">
            <!-- 简单的格式化，或者你可以用 dayjs -->
            {{ new Date(row.submitTime).toLocaleString() }}
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="doctorDialogVisible = false">取 消</el-button>
          <el-button type="danger" @click="handleReject('doctors')">退 回</el-button>
          <el-button type="success" @click="handleApprove('doctors')">通 过</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
// ✅ 引入 ElLoading
import { ElMessage, ElMessageBox, ElLoading } from 'element-plus';
import { ArrowLeft, Refresh, SwitchButton, View, CloseBold, Select, Right } from '@element-plus/icons-vue';
import {
  getInfo,
  getPendingList,
  auditModule,
  getHospitalDepartmentInfo,
  getDoctorListByMedins,
  getDoctorAuditList
} from '@/api/api.js';

const router = useRouter();

// 响应式状态
const listLoading = ref(false);
const detailLoading = ref(false);
const pendingList = ref([]);
const selectedMedicalCode = ref(null);
const info = ref({});
const bedDialogVisible = ref(false);
const doctorDialogVisible = ref(false);
const bedDetailsData = ref([]);
const doctorDetailsData = ref([]);
const departmentOptions = ref([]);

// 计算属性
const approverLevel = computed(() => {
  const myCode = localStorage.getItem('username');
  if (myCode && myCode.startsWith('S1')) return 1;
  if (myCode && myCode.startsWith('S2')) return 2;
  return 0;
});

const hasPendingTasks = computed(() => {
  if (!info.value || info.value.statusBasic === undefined) return false;
  return isPending(info.value.statusBasic) || isPending(info.value.statusBeds) || isPending(info.value.statusDoctors);
});

// 方法
const fetchList = async () => {
  const myCode = localStorage.getItem('username');
  if (!myCode) return;
  listLoading.value = true;
  try {
    pendingList.value = await getPendingList(myCode) || [];
  } catch(e) {
    ElMessage.error('获取待办列表失败');
  } finally {
    listLoading.value = false;
  }
};

const isPending = (status) => status === approverLevel.value;

const handleReview = (row) => {
  selectedMedicalCode.value = row.medicalCode;
  loadDetail();
};

const loadDetail = async () => {
  if (!selectedMedicalCode.value) return;
  detailLoading.value = true;
  try {
    info.value = await getInfo(selectedMedicalCode.value);
  } catch(e) {
    ElMessage.error('加载机构详情失败');
  } finally {
    detailLoading.value = false;
  }
};

const goBack = () => {
  selectedMedicalCode.value = null;
  fetchList();
};

// 查看详情逻辑
const viewDetails = async (moduleType) => {
  if (moduleType === 'beds') {
    try {
      bedDetailsData.value = await getHospitalDepartmentInfo(selectedMedicalCode.value) || [];
      bedDialogVisible.value = true;
    } catch (e) { ElMessage.error('加载科室详情失败'); }
  } else if (moduleType === 'doctors') {
    try {
      // 1. 获取审批快照列表 (查 audit 表)
      const auditRes = await getDoctorAuditList(selectedMedicalCode.value, approverLevel.value);

      // 2. 直接赋值，不需要复杂的 map 转换，因为 auditRes 里的数据已经是我们想要的格式了
      doctorDetailsData.value = auditRes || [];

      doctorDialogVisible.value = true;
    } catch (e) { ElMessage.error('加载医师详情失败'); }
  }
};

// 辅助方法：将科室名称转换为 ID 数组
const getDepartmentIds = (mainDeptLabel, subDeptLabel) => {
  if (!mainDeptLabel) return [];
  const ids = [];
  const mainDept = departmentOptions.value.find(d => d.label === mainDeptLabel);
  if (mainDept) {
    ids.push(mainDept.id);
    if (subDeptLabel && mainDept.children) {
      const subDept = mainDept.children.find(s => s.label === subDeptLabel);
      if (subDept) ids.push(subDept.id);
    }
  }
  return ids;
};

// 辅助方法：将科室 ID 数组转换为名称字符串
const getDepartmentLabel = (ids) => {
  if (!ids || ids.length === 0) return '';
  const labels = [];
  let currentLevel = departmentOptions.value;
  for (const id of ids) {
    const item = currentLevel.find(opt => opt.id === id);
    if (item) {
      labels.push(item.label);
      currentLevel = item.children || [];
    }
  }
  return labels.join(' / ');
};

const handleApprove = (moduleType) => {
  ElMessageBox.confirm(`确定要通过该模块的审批吗？`, '确认通过', { type: 'success', confirmButtonText: '确定' })
      .then(() => doModuleAudit(moduleType, 1, ''));
};

const handleReject = (moduleType) => {
  ElMessageBox.prompt('请输入退回原因', '确认退回', {
    confirmButtonText: '确认退回',
    cancelButtonText: '取消',
    inputType: 'textarea',
    inputValidator: (val) => !!val || '退回原因不能为空',
  }).then(({ value }) => doModuleAudit(moduleType, 0, value));
};

const doModuleAudit = async (moduleType, action, opinion) => {
  const approverCode = localStorage.getItem('username');
  if (!approverCode) return ElMessage.error('无法获取审批人身份');

  const loadingInstance = ElLoading.service({ text: '正在提交...', background: 'rgba(0, 0, 0, 0.7)' });
  try {
    await auditModule(approverCode, selectedMedicalCode.value, moduleType, action, opinion);
    ElMessage.success('操作成功');
    if (moduleType === 'beds') bedDialogVisible.value = false;
    if (moduleType === 'doctors') doctorDialogVisible.value = false;
    await loadDetail(); // 刷新详情
  } catch (error) {
    const errorMsg = error.response?.data || '操作失败';
    ElMessage.error(errorMsg);
  } finally {
    loadingInstance.close();
  }
};

const getImageSrc = (path) => path ? (path.startsWith('http') ? path : `http://localhost:8087${path}`) : '';

const logout = () => {
  localStorage.removeItem('username');
  router.push('/');
};

onMounted(() => { fetchList(); });
</script>

<style scoped>
.audit-container { padding: 24px; background-color: #f5f7fa; min-height: 100vh; }
.box-card { max-width: 1200px; margin: 0 auto; border-radius: 12px; }
.header-content, .card-header-flex { display: flex; justify-content: space-between; align-items: center; }
.welcome-title, .header-title { font-size: 22px; font-weight: 600; }
.task-tag { border: 1px solid; }
.detail-container { padding: 10px; }
.info-header { border-bottom: 1px solid #eee; padding-bottom: 15px; margin-bottom: 20px; }
.modules-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 20px; }
.module-audit-card { border-radius: 8px; }
.card-title { font-weight: bold; font-size: 16px; }
.module-content { flex: 1; color: #666; font-size: 14px; margin-bottom: 20px; }
.description-text { line-height: 1.8; }
.module-actions { border-top: 1px solid #f0f0f0; padding-top: 15px; text-align: right; }
.full-width { width: 100%; }
.dialog-footer { display: flex; justify-content: flex-end; align-items: center; }
</style>