<template>
  <div class="step-container">
    <el-card class="step-card" shadow="hover">
      <!-- 1. 头部区域：更现代的布局 -->
      <template #header>
        <div class="step-header-wrapper">
          <div class="header-left">
            <el-page-header @back="$router.push('/dashboard')" icon="ArrowLeft">
              <template #content>
                <span class="header-title">科室床位填报</span>
              </template>
            </el-page-header>
          </div>
          <div class="header-right">
            <!-- 状态标签 -->
            <el-tag :type="statusType" effect="dark" size="large" round>
              {{ statusText }}
            </el-tag>
          </div>
        </div>
      </template>

      <!-- 2. 顶部统计仪表盘：可视化展示 -->
      <div class="dashboard-panel">
        <el-row :gutter="20">
          <el-col :span="12">
            <div class="stat-item">
              <span class="stat-label">全院开放床位 (填写进度)</span>
              <el-progress
                  :percentage="calcPercentage(currentTotalOpen, institutionData.openBeds)"
                  :status="getProgressStatus(currentTotalOpen, institutionData.openBeds)"
                  :stroke-width="18"
                  text-inside
              />
              <div class="stat-numbers">
                <span class="current">{{ currentTotalOpen }}</span> / <span class="total">{{ institutionData.openBeds }}</span>
              </div>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="stat-item">
              <span class="stat-label">全院核定床位 (填写进度)</span>
              <el-progress
                  :percentage="calcPercentage(currentTotalApproved, institutionData.approvedBeds)"
                  :status="getProgressStatus(currentTotalApproved, institutionData.approvedBeds)"
                  :stroke-width="18"
                  text-inside
              />
              <div class="stat-numbers">
                <span class="current">{{ currentTotalApproved }}</span> / <span class="total">{{ institutionData.approvedBeds }}</span>
              </div>
            </div>
          </el-col>
        </el-row>
      </div>

      <div class="step-content">
        <!-- 锁定/退回提示 -->
        <el-alert
            v-if="isLocked"
            title="当前模块已提交或审批通过，暂不支持修改"
            type="info"
            show-icon
            :closable="false"
            class="mb-20"
        />
        <el-alert
            v-if="statusBeds === 4"
            title="审核被退回，请根据意见修改后重新提交"
            type="error"
            show-icon
            :closable="false"
            class="mb-20"
        />

        <!-- 3. 操作栏：一键展开/折叠 -->
        <div class="action-bar" v-if="!isLocked">
          <el-button-group>
            <el-button size="small" icon="Expand" @click="toggleAll(true)">全部展开</el-button>
            <el-button size="small" icon="Fold" @click="toggleAll(false)">全部折叠</el-button>
          </el-button-group>
          <span class="tip-text" v-if="!isLocked"> * 请点击下方列表箭头展开科室填写明细</span>
        </div>

        <el-form
            ref="formRef"
            :model="formData"
            class="bed-allocation-form"
            :disabled="isLocked"
        >
          <!-- 4. 表格区域：增加样式类 row-class-name -->
          <el-table
              ref="tableRef"
              :data="categoryData"
              style="width: 100%"
              row-key="id"
              :expand-row-keys="expandedRows"
              @expand-change="handleExpandChange"
              :tree-props="{children: 'children', hasChildren: 'hasChildren'}"
              :row-class-name="tableRowClassName"
              border
          >
            <!-- 科室名称列：增加图标 -->
            <el-table-column prop="label" label="科室层级架构" min-width="200">
              <template #default="{ row }">
                <div class="dept-name-cell">
                  <!-- 判断是父节点还是子节点显示不同图标 -->
                  <el-icon v-if="hasChildren(row)" class="dept-icon parent-icon"><Folder /></el-icon>
                  <el-icon v-else class="dept-icon child-icon"><Document /></el-icon>
                  <span :class="{'parent-text': hasChildren(row)}">{{ row.label }}</span>
                </div>
              </template>
            </el-table-column>

            <el-table-column label="开放床位数" width="220" align="center">
              <template #default="{ row }">
                <!-- 叶子节点：输入框 -->
                <el-input-number
                    v-if="!hasChildren(row)"
                    v-model="row.openBeds"
                    :min="0"
                    controls-position="right"
                    :disabled="isLocked"
                    @change="calculateTotal"
                    class="input-bed"
                />
                <!-- 父节点：汇总Tag -->
                <el-tag v-else type="info" effect="plain" round>
                  汇总: {{ calculateNodeTotal(row, 'openBeds') }}
                </el-tag>
              </template>
            </el-table-column>

            <el-table-column label="核定床位数" width="220" align="center">
              <template #default="{ row }">
                <el-input-number
                    v-if="!hasChildren(row)"
                    v-model="row.approvedBeds"
                    :min="0"
                    controls-position="right"
                    :disabled="isLocked"
                    @change="calculateTotal"
                    class="input-bed"
                />
                <el-tag v-else type="info" effect="plain" round>
                  汇总: {{ calculateNodeTotal(row, 'approvedBeds') }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>

          <!-- 5. 底部按钮区：悬浮或居中 -->
          <div class="form-footer">
            <div v-if="!isLocked">
              <el-button type="info" icon="DocumentChecked" @click="handleSaveDraft" :loading="submitting">暂存草稿</el-button>
              <el-button type="primary" icon="Promotion" @click="handleSubmitAudit" :loading="submitting" class="submit-btn">提交审核</el-button>
            </div>
            <div v-else>
              <el-button @click="$router.push('/dashboard')">返回仪表盘</el-button>
            </div>
          </div>
        </el-form>
      </div>
    </el-card>
  </div>
</template>

<script setup>
/**
 * 使用 <script setup> 语法糖重构，代码更简洁，逻辑更清晰
 */
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Folder, Document, Expand, Fold, ArrowLeft, DocumentChecked, Promotion } from '@element-plus/icons-vue'
import { getInfo, getHospitalDepartmentInfo, submitDepartmentBeds, submitModule } from '@/api/api.js'

const router = useRouter()

// ================= 数据定义 =================
const statusBeds = ref(0)
const expandedRows = ref([])
const formData = ref({}) // 仅用于 Form 绑定，实际数据操作 categoryData
const categoryData = ref([])
const institutionData = ref({ openBeds: 0, approvedBeds: 0 })
const currentTotalOpen = ref(0)
const currentTotalApproved = ref(0)
const submitting = ref(false)

// ================= 计算属性 =================
const isLocked = computed(() => {
  return [1, 2].includes(statusBeds.value)
})

const statusText = computed(() => {
  const map = {0: '草稿', 1: '待一审', 2: '待二审', 3: '已通过', 4: '已退回'}
  return map[statusBeds.value] || '未知'
})

const statusType = computed(() => {
  const map = {0: 'info', 1: 'warning', 2: 'warning', 3: 'success', 4: 'danger'}
  return map[statusBeds.value] || 'info'
})

const totalMismatch = computed(() => {
  return (
      currentTotalOpen.value !== institutionData.value.openBeds ||
      currentTotalApproved.value !== institutionData.value.approvedBeds
  )
})

// ================= 核心逻辑 =================

// 初始化数据
const fetchData = async () => {
  const code = localStorage.getItem('username')
  if (!code) return

  try {
    // 并发请求
    const [infoRes, treeRes] = await Promise.all([
      getInfo(code),
      getHospitalDepartmentInfo(code)
    ])

    // 处理基础信息
    institutionData.value = {
      openBeds: infoRes.openBeds || 0,
      approvedBeds: infoRes.beds || 0
    }
    statusBeds.value = infoRes.statusBeds || 0

    // 处理树形数据
    categoryData.value = treeRes || []
    calculateTotal() // 初始计算

    // 默认展开所有行（提升体验）
    toggleAll(true)

  } catch (e) {
    console.error("加载数据失败", e)
  }
}

// 辅助：判断是否有子节点
const hasChildren = (row) => {
  return row.children && row.children.length > 0
}

// 辅助：计算进度条百分比
const calcPercentage = (current, total) => {
  if (!total || total === 0) return 0
  const p = (current / total) * 100
  return p > 100 ? 100 : parseFloat(p.toFixed(1))
}

// 辅助：进度条颜色状态
const getProgressStatus = (current, total) => {
  if (current === total) return 'success'
  if (current > total) return 'exception' // 红色警告
  return '' // 默认蓝色
}

// 递归计算节点总数
const calculateNodeTotal = (node, field) => {
  if (!hasChildren(node)) {
    return node[field] || 0
  }
  return node.children.reduce((sum, child) => {
    return sum + calculateNodeTotal(child, field)
  }, 0)
}

// 计算全页面总和
const calculateTotal = () => {
  let totalOpen = 0
  let totalApproved = 0
  categoryData.value.forEach(node => {
    totalOpen += calculateNodeTotal(node, 'openBeds')
    totalApproved += calculateNodeTotal(node, 'approvedBeds')
  })
  currentTotalOpen.value = totalOpen
  currentTotalApproved.value = totalApproved
}

// ✅ 修复后的：行展开/收起逻辑
const handleExpandChange = (row, expanded) => {
  if (expanded) {
    if(!expandedRows.value.includes(row.id)) expandedRows.value.push(row.id)
  } else {
    expandedRows.value = expandedRows.value.filter(id => id !== row.id)
  }
}

// 一键展开/折叠
const toggleAll = (expand) => {
  if (!expand) {
    expandedRows.value = []
  } else {
    const ids = []
    const traverse = (nodes) => {
      nodes.forEach(node => {
        if (hasChildren(node)) {
          ids.push(node.id)
          traverse(node.children)
        }
      })
    }
    traverse(categoryData.value)
    expandedRows.value = ids
  }
}

// 表格行样式：区分父子节点
const tableRowClassName = ({ row }) => {
  if (hasChildren(row)) {
    return 'parent-row-bg' // CSS类名
  }
  return ''
}

// 提交数据封装
const doSubmitData = () => {
  return new Promise((resolve, reject) => {
    const flatList = []
    const code = localStorage.getItem('username')

    const traverse = (nodes, parentName = null) => {
      nodes.forEach(node => {
        if (!hasChildren(node)) {
          flatList.push({
            hospitalCode: code,
            mainDept: parentName ? parentName : node.label,
            subDept: parentName ? node.label : "",
            approvedBeds: node.approvedBeds || 0,
            openBeds: node.openBeds || 0
          })
        } else {
          traverse(node.children, node.label)
        }
      })
    }
    traverse(categoryData.value)
    if (flatList.length === 0) {
      reject('没有可提交的数据')
      return
    }
    submitDepartmentBeds(flatList).then(resolve).catch(reject)
  })
}

// 暂存
const handleSaveDraft = () => {
  submitting.value = true
  doSubmitData().then(() => {
    ElMessage.success('草稿保存成功')
    fetchData()
  }).finally(() => submitting.value = false)
}

// 提交审核
const handleSubmitAudit = () => {
  if (totalMismatch.value) {
    ElMessage.error({
      message: '床位总数不匹配！请确保明细之和等于全院总数',
      duration: 5000,
      showClose: true
    })
    return
  }

  ElMessageBox.confirm(
      '提交后将进入审核流程，期间无法修改数据，确认提交吗？',
      '确认提交',
      {
        confirmButtonText: '确定提交',
        cancelButtonText: '我再看看',
        type: 'warning'
      }
  ).then(() => {
    submitting.value = true
    doSubmitData().then(() => {
      return submitModule(localStorage.getItem('username'), 'beds')
    }).then(() => {
      ElMessage.success('提交成功，等待审核')
      router.push('/dashboard')
    }).catch(err => {
      console.error(err)
      ElMessage.error('提交失败')
    }).finally(() => {
      submitting.value = false
    })
  })
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped>
.step-container {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: calc(100vh - 40px);
}

.step-card {
  max-width: 1200px;
  margin: 0 auto;
  border-radius: 8px;
}

/* 头部样式 */
.step-header-wrapper {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.header-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

/* 仪表盘样式 */
.dashboard-panel {
  background: #fdfdfd;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  padding: 20px;
  margin-bottom: 25px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.02);
}
.stat-item {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.stat-label {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}
.stat-numbers {
  text-align: right;
  font-size: 13px;
  color: #909399;
  margin-top: 5px;
}
.stat-numbers .current {
  color: #409eff;
  font-weight: bold;
  font-size: 16px;
}
.stat-numbers .total {
  font-weight: bold;
}

/* 操作栏 */
.action-bar {
  margin-bottom: 15px;
  display: flex;
  align-items: center;
  gap: 10px;
}
.tip-text {
  font-size: 12px;
  color: #909399;
}

/* 表格样式定制 */
.bed-allocation-form :deep(.el-table) {
  border-radius: 4px;
  overflow: hidden;
}

/* 自定义行背景：父节点 */
.bed-allocation-form :deep(.parent-row-bg) {
  background-color: #f2f6fc !important; /* 浅蓝灰色背景 */
}
.bed-allocation-form :deep(.parent-row-bg:hover > td) {
  background-color: #e6eefb !important;
}

/* 科室名称列样式 */
.dept-name-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}
.dept-icon {
  font-size: 16px;
}
.parent-icon {
  color: #e6a23c; /* 文件夹颜色 */
}
.child-icon {
  color: #909399;
}
.parent-text {
  font-weight: 600;
  color: #303133;
}

.input-bed {
  width: 100%;
}

.mb-20 {
  margin-bottom: 20px;
}

.form-footer {
  margin-top: 40px;
  padding-top: 20px;
  border-top: 1px solid #ebeef5;
  text-align: center;
}
.submit-btn {
  padding-left: 30px;
  padding-right: 30px;
}
</style>