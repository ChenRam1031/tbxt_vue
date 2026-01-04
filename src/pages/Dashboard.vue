<template>
  <div class="dashboard-container">
    <!-- 顶部欢迎卡片 -->
    <el-card class="page-header-card" shadow="never">
      <div class="header-content">
        <div class="header-left">
          <h2 class="welcome-title">📊 填报工作台</h2>
          <p class="welcome-text">欢迎您，{{ info.name || '加载中...' }}！请在这里开始您的信息填报与管理工作。</p>
        </div>
        <div class="header-right">
          <el-button type="danger" plain icon="SwitchButton" @click="logout" round>退出登录</el-button>
        </div>
      </div>
    </el-card>

    <!-- 模块卡片区域 -->
    <div class="cards-wrapper">
      <!-- 1. 基础信息 -->
      <ModuleCard
          title="🏥 基础信息"
          description="机构名称、等级、资质图片等核心档案"
          :status="info.statusBasic"
          :opinion="info.opinionBasic"
          style="border-color: #409eff;"
          @navigate="$router.push('/step1')"
      />

      <!-- 2. 科室床位 -->
      <ModuleCard
          title="🛏️ 科室床位"
          description="科室结构、核定/开放床位数分配"
          :status="info.statusBeds"
          :opinion="info.opinionBeds"
          style="border-color: #67c23a;"
          @navigate="$router.push('/step2')"
      />

      <!-- 3. 医师信息 -->
      <ModuleCard
          title="👨‍⚕️ 医师人员"
          description="医师名单、科室归属关系调整"
          :status="info.statusDoctors"
          :opinion="info.opinionDoctors"
          style="border-color: #e6a23c;"
          @navigate="$router.push('/step3')"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { getInfo } from '@/api/api.js';
import { SwitchButton } from '@element-plus/icons-vue';
// 引入子组件
import ModuleCard from './components/ModuleCard.vue';

const router = useRouter();
const medicalCode = localStorage.getItem('username');
const info = ref({});

const refresh = async () => {
  if (!medicalCode) return;
  try {
    info.value = await getInfo(medicalCode);
  } catch(e) { console.error(e); }
};

const logout = () => {
  localStorage.removeItem('username');
  router.push('/login');
};

onMounted(() => {
  refresh();
});
</script>

<style scoped>
.dashboard-container {
  padding: 24px;
  background-color: #f5f7fa;
  min-height: 100vh;
}
.page-header-card {
  border-radius: 12px;
  border: none;
  margin-bottom: 24px;
}
.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.welcome-title {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 10px;
}
.welcome-text {
  color: #606266;
  font-size: 14px;
}
.cards-wrapper {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 24px;
}
</style>