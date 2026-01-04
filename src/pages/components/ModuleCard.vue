<template>
  <el-card shadow="hover" class="module-card" :body-style="{ display: 'flex', flexDirection: 'column', height: '100%' }">
    <template #header>
      <div class="card-header">
        <span class="card-title">{{ title }}</span>
        <el-tag :type="statusType" effect="light" round>{{ statusText }}</el-tag>
      </div>
    </template>

    <div class="card-content">
      <p class="description">{{ description }}</p>

      <!-- 进度条 -->
      <el-steps :active="activeStep" finish-status="success" simple class="status-steps">
        <el-step title="填报"></el-step>
        <el-step title="一审"></el-step>
        <el-step title="二审"></el-step>
        <el-step title="完成"></el-step>
      </el-steps>

      <!-- 退回原因展示 -->
      <div v-if="status === 4" class="reject-reason">
        <el-icon><WarningFilled /></el-icon>
        <span><strong>退回原因:</strong> {{ opinion || '无详细意见' }}</span>
      </div>
    </div>

    <div class="card-footer">
      <el-button
          :type="buttonType"
          :icon="buttonIcon"
          :disabled="isLocked"
          @click="$emit('navigate')"
          class="action-button"
          round
      >
        {{ buttonText }}
      </el-button>
    </div>
  </el-card>
</template>

<script setup>
import { computed } from 'vue';
import { Edit, View, Refresh, WarningFilled } from '@element-plus/icons-vue';

const props = defineProps({
  title: String,
  description: String,
  status: Number, // 0:草稿, 1:一审, 2:二审, 3:通过, 4:退回
  opinion: String
});

defineEmits(['navigate']);

const statusMap = {
  0: { text: '草稿', type: 'info', step: 0 },
  1: { text: '待一审', type: 'warning', step: 1 },
  2: { text: '待二审', type: 'warning', step: 2 },
  3: { text: '已通过', type: 'success', step: 4 },
  4: { text: '已退回', type: 'danger', step: 0 }
};

const statusInfo = computed(() => statusMap[props.status] || { text: '未知', type: 'info', step: 0 });
const statusText = computed(() => statusInfo.value.text);
const statusType = computed(() => statusInfo.value.type);
const activeStep = computed(() => statusInfo.value.step);

// 锁定逻辑：审核中(1,2) 不可编辑，但如果是3(已通过)允许重新提交
const isLocked = computed(() => props.status === 1 || props.status === 2);

const buttonText = computed(() => {
  if (isLocked.value) return '审核中 (仅查看)';
  if (props.status === 3) return '修改 / 查看详情';
  if (props.status === 4) return '重新填报';
  return '开始填报';
});

const buttonType = computed(() => {
  if(props.status === 4) return 'danger';
  if(props.status === 3) return ''; // 默认样式
  return 'primary';
});

const buttonIcon = computed(() => {
  if (isLocked.value) return View;
  if (props.status === 4) return Refresh;
  return Edit;
});
</script>

<style scoped>
.module-card {
  border-radius: 12px;
  border-top: 4px solid;
  display: flex;
  flex-direction: column;
  transition: all 0.3s ease;
}
.module-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.08);
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.card-title {
  font-weight: 600;
  font-size: 18px;
}
.card-content {
  flex-grow: 1;
  color: #606266;
  font-size: 14px;
}
.description {
  margin-bottom: 20px;
  min-height: 40px;
}
.status-steps {
  padding: 10px 0;
  background-color: transparent;
}
:deep(.el-step.is-simple .el-step__title) {
  font-size: 12px;
}
.reject-reason {
  margin-top: 15px;
  padding: 10px;
  background-color: #fef0f0;
  color: #f56c6c;
  border: 1px solid #fde2e2;
  border-radius: 4px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}
.card-footer {
  text-align: center;
  padding-top: 20px;
  border-top: 1px solid #f0f0f0;
}
.action-button {
  width: 100%;
}
</style>