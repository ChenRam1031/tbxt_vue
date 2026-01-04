<template>
  <div class="step-container">
    <el-card class="step-card" shadow="hover">
      <template #header>
        <div class="step-header-wrapper">
          <div class="header-left">
            <el-page-header @back="$router.push('/dashboard')" icon="ArrowLeft">
              <template #content>
                <span class="header-title">医师信息管理</span>
              </template>
            </el-page-header>
          </div>
          <div class="header-right">
            <el-tag :type="statusType" effect="dark" size="large" round>{{ statusText }}</el-tag>
          </div>
        </div>
      </template>

      <div class="step-content">
        <!-- 锁定提示 -->
        <el-alert v-if="isLocked" title="当前模块已提交或审批通过，暂不支持修改" type="info" show-icon :closable="false" class="mb-20" />
        <el-alert v-if="statusDoctors === 4" title="审核被退回，请根据意见修改后重新提交" type="error" show-icon :closable="false" class="mb-20" />

        <div class="physician-management">
          <!-- 统计横幅 -->
          <div class="unassigned-info">
            <el-alert
                :title="unassignedCount > 0 ? `还有 ${unassignedCount} 名医师未分配科室，请尽快分配` : '所有医师已分配完毕'"
                :type="unassignedCount > 0 ? 'warning' : 'success'"
                show-icon
                :closable="false"
            />
          </div>

          <div class="physician-layout">
            <!-- 左侧侧边栏：分类 -->
            <div class="sidebar-panel">
              <div class="panel-header">医师职称</div>
              <el-menu :default-active="activeTitle" class="custom-menu" @select="handleTitleSelect">
                <el-menu-item v-for="title in physicianTitles" :key="title.key" :index="title.key">
                  <div class="menu-content">
                    <span>{{ title.label }}</span>
                    <el-tag size="small" :type="getTitleUnassignedCount(title.key) > 0 ? 'warning' : 'info'" effect="light" round>
                      {{ getTitlePhysicianCount(title.key) }}
                    </el-tag>
                  </div>
                </el-menu-item>
              </el-menu>
            </div>

            <!-- 右侧主内容 -->
            <div class="main-panel">
              <!-- 搜索栏 -->
              <div class="search-bar">
                <el-input
                    v-model="searchQuery"
                    placeholder="搜索姓名、代码或科室..."
                    prefix-icon="Search"
                    clearable
                    @input="currentPage = 1"
                    style="width: 300px"
                />
              </div>

              <el-table :data="paginatedPhysicians" style="width: 100%" border stripe>
                <el-table-column prop="code" label="医师代码" width="120" />
                <el-table-column prop="name" label="姓名" width="120">
                  <template #default="{row}">
                    <span class="font-bold">{{ row.name }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="title" label="职称" width="120" />
                <el-table-column prop="specialty" label="专业" show-overflow-tooltip />

                <el-table-column label="分配状态" width="100" align="center">
                  <template #default="{ row }">
                    <el-tag v-if="!row.department || row.department.length === 0" type="danger" size="small">未分配</el-tag>
                    <el-tag v-else type="success" size="small">已分配</el-tag>
                  </template>
                </el-table-column>

                <el-table-column label="所属科室" min-width="250">
                  <template #default="scope">
                    <div class="department-cell">
                      <!-- 编辑状态 -->
                      <el-cascader
                          v-if="editingRow === scope.row.id"
                          v-model="scope.row.department"
                          :options="departmentOptions"
                          :props="cascaderProps"
                          filterable
                          clearable
                          placeholder="请选择科室"
                          class="dept-cascader"
                      />
                      <!-- 只读状态 -->
                      <span v-else>
                         {{ getDepartmentLabel(scope.row.department) || '-' }}
                      </span>
                    </div>
                  </template>
                </el-table-column>

                <el-table-column label="操作" width="160" align="center" fixed="right">
                  <template #default="scope">
                    <div v-if="!isLocked">
                      <div v-if="editingRow === scope.row.id" class="action-btns">
                        <el-button type="success" link size="small" @click="updatePhysicianDepartment(scope.row)">保存</el-button>
                        <el-button type="info" link size="small" @click="cancelEdit">取消</el-button>
                      </div>
                      <div v-else>
                        <el-button type="primary" link size="small" icon="Edit" @click="startEdit(scope.row)">分配科室</el-button>
                      </div>
                    </div>
                    <span v-else class="locked-text">已锁定</span>
                  </template>
                </el-table-column>
              </el-table>

              <!-- 分页 -->
              <div class="pagination-wrapper">
                <el-pagination
                    v-model:current-page="currentPage"
                    v-model:page-size="pageSize"
                    :total="filteredPhysicians.length"
                    layout="total, prev, pager, next"
                    background
                />
              </div>
            </div>
          </div>

          <!-- 底部按钮 -->
          <div class="form-footer">
            <div v-if="!isLocked">
              <el-button
                  type="primary"
                  icon="Promotion"
                  @click="handleSubmitAudit"
                  class="submit-btn"
                  :disabled="unassignedCount > 0"
              >
                提交审核
              </el-button>
              <div class="submit-tip" v-if="unassignedCount > 0">需分配完所有医师后才可提交</div>
            </div>
            <div v-else>
              <el-button @click="$router.push('/dashboard')">返回仪表盘</el-button>
            </div>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft, Search, Edit, Promotion } from '@element-plus/icons-vue'
import { getDoctorListByMedins, updateDoctorDepartment, getHospitalDepartmentInfo, getInfo, submitModule } from '@/api/api.js'

const router = useRouter()

// 状态定义
const statusDoctors = ref(0)
const activeTitle = ref('director')
const searchQuery = ref('')
const physicians = ref([])
const departmentOptions = ref([])
const editingRow = ref(null)
const originalDepartment = ref([])
const currentPage = ref(1)
const pageSize = ref(10)

const physicianTitles = [
  { key: 'director', label: '主任医师' },
  { key: 'deputy_director', label: '副主任医师' },
  { key: 'attending', label: '主治医师' },
  { key: 'resident', label: '住院医师' },
  { key: 'physician', label: '医士' },
  { key: 'other', label: '其他人员' }
]

const cascaderProps = {
  value: 'id', label: 'label', children: 'children', expandTrigger: 'hover', checkStrictly: false
}

// 计算属性
// 锁定逻辑：1(待一审), 2(待二审) 时锁定。
const isLocked = computed(() => [1, 2].includes(statusDoctors.value))

const statusText = computed(() => {
  const map = {0: '草稿', 1: '待一审', 2: '待二审', 3: '已通过', 4: '已退回'}
  return map[statusDoctors.value] || '未知'
})

const statusType = computed(() => {
  const map = {0: 'info', 1: 'warning', 2: 'warning', 3: 'success', 4: 'danger'}
  return map[statusDoctors.value] || 'info'
})

const filteredPhysicians = computed(() => {
  let list = physicians.value.filter(p => p.titleKey === activeTitle.value)
  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase()
    list = list.filter(p =>
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.code && p.code.toLowerCase().includes(q)) ||
        (getDepartmentLabel(p.department).includes(q))
    )
  }
  return list
})

const paginatedPhysicians = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredPhysicians.value.slice(start, start + pageSize.value)
})

const unassignedCount = computed(() => {
  return physicians.value.filter(p => !p.department || p.department.length === 0).length
})

// 方法
const fetchStatus = async (code) => {
  const res = await getInfo(code)
  statusDoctors.value = res.statusDoctors || 0
}

const fetchPhysicians = async (code) => {
  try {
    const res = await getDoctorListByMedins(code)
    physicians.value = res.map(doctor => {
      let title = '其他'; let titleKey = 'other';
      switch (doctor.drProTechDuty) {
        case '1': title = '医士'; titleKey = 'physician'; break;
        case '2': title = '医师'; titleKey = 'resident'; break;
        case '3': title = '主治医师'; titleKey = 'attending'; break;
        case '4': title = '副主任医师'; titleKey = 'deputy_director'; break;
        case '5': title = '主任医师'; titleKey = 'director'; break;
      }

      let department = []
      if (doctor.mainDept) {
        const mainDeptObj = departmentOptions.value.find(dept => dept.label === doctor.mainDept)
        if (mainDeptObj) {
          department.push(mainDeptObj.id)
          if (doctor.subDept && mainDeptObj.children) {
            const subDeptObj = mainDeptObj.children.find(sub => sub.label === doctor.subDept)
            if (subDeptObj) department.push(subDeptObj.id)
          }
        }
      }

      return {
        id: doctor.drCode,
        code: doctor.drCode,
        uuid: doctor.uuid,
        title, titleKey,
        name: doctor.drName,
        specialty: doctor.drPracScpName,
        department
      }
    })
  } catch (e) {
    console.error(e)
  }
}

const fetchDepartments = async (code) => {
  const res = await getHospitalDepartmentInfo(code)
  departmentOptions.value = res.map(dept => ({
    id: dept.id,
    code: dept.code,
    label: dept.label,
    children: dept.children ? dept.children.map(subDept => ({
      id: subDept.id, code: subDept.code, label: subDept.label
    })) : []
  }))
  await fetchPhysicians(code)
}

const handleTitleSelect = (key) => {
  activeTitle.value = key
  currentPage.value = 1
}

const getTitlePhysicianCount = (titleKey) => {
  return physicians.value.filter(p => p.titleKey === titleKey).length
}

const getTitleUnassignedCount = (titleKey) => {
  return physicians.value.filter(p => p.titleKey === titleKey && (!p.department || p.department.length === 0)).length
}

const getDepartmentLabel = (departmentIds) => {
  if (!departmentIds || departmentIds.length === 0) return ''
  const labels = []
  let currentOptions = departmentOptions.value
  for (const id of departmentIds) {
    const found = currentOptions.find(opt => opt.id === id)
    if (found) {
      labels.push(found.label)
      currentOptions = found.children || []
    }
  }
  return labels.join(' / ')
}

// 编辑逻辑
const startEdit = (row) => {
  editingRow.value = row.id
  originalDepartment.value = [...(row.department || [])]
}

const cancelEdit = () => {
  const row = physicians.value.find(p => p.id === editingRow.value)
  if (row) row.department = [...originalDepartment.value]
  editingRow.value = null
}

const updatePhysicianDepartment = async (physician) => {
  if (!physician.department || physician.department.length === 0) {
    ElMessage.warning('请选择要分配的科室')
    return
  }

  let mainDept = ''; let subDept = ''
  if (physician.department.length > 0) {
    const m = departmentOptions.value.find(o => o.id === physician.department[0])
    if (m) mainDept = m.label
  }
  if (physician.department.length > 1) {
    const m = departmentOptions.value.find(o => o.id === physician.department[0])
    if (m && m.children) {
      const s = m.children.find(o => o.id === physician.department[1])
      if (s) subDept = s.label
    }
  }

  try {
    // ✅ 关键修改：获取 medicalCode 并传递给 API
    // 这样后端才能创建带有 medicalCode 的审批快照
    const medicalCode = localStorage.getItem('username');

    await updateDoctorDepartment(medicalCode, physician.uuid, mainDept, subDept)
    ElMessage.success(`医师 ${physician.name} 的变更申请已提交`)
    editingRow.value = null
    // 提交后可以刷新一下状态，因为后端会把状态改为 1 (待审核)
    fetchStatus(medicalCode)
  } catch (e) {
    ElMessage.error('提交失败')
  }
}

const handleSubmitAudit = () => {
  if (unassignedCount.value > 0) return
  ElMessageBox.confirm('提交后将进入审核流程，无法修改，确定提交吗？', '提示', {
    type: 'warning', confirmButtonText: '确定提交'
  }).then(() => {
    return submitModule(localStorage.getItem('username'), 'doctors')
  }).then(() => {
    ElMessage.success('医师信息已提交审核')
    router.push('/dashboard')
  }).catch(() => {})
}

onMounted(() => {
  const code = localStorage.getItem('username')
  if (code) {
    fetchStatus(code)
    fetchDepartments(code)
  }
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
.step-header-wrapper {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.header-title { font-size: 18px; font-weight: 600; color: #303133; }
.mb-20 { margin-bottom: 20px; }
.font-bold { font-weight: bold; }

.physician-management { margin-top: 10px; }
.unassigned-info { margin-bottom: 20px; }

/* 左右布局 */
.physician-layout {
  display: flex;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  background: #fff;
  min-height: 500px;
}

/* 左侧侧边栏 */
.sidebar-panel {
  width: 240px;
  border-right: 1px solid #ebeef5;
  background-color: #fcfcfc;
}
.panel-header {
  padding: 15px 20px;
  font-weight: 600;
  background-color: #fafafa;
  border-bottom: 1px solid #ebeef5;
  color: #606266;
}
.custom-menu {
  border-right: none;
  background-color: transparent;
}
.menu-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

/* 右侧主内容 */
.main-panel {
  flex: 1;
  padding: 20px;
}
.search-bar {
  margin-bottom: 15px;
  display: flex;
  justify-content: flex-end;
}
.dept-cascader { width: 100%; }

.locked-text { font-size: 12px; color: #909399; }

.pagination-wrapper {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

.form-footer {
  text-align: center;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid #ebeef5;
}
.submit-tip {
  font-size: 12px;
  color: #f56c6c;
  margin-top: 8px;
}
.submit-btn {
  padding-left: 30px;
  padding-right: 30px;
}
.action-btns {
  display: flex;
  gap: 8px;
  justify-content: center;
}
</style>