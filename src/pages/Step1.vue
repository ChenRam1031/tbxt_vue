<template>
  <div class="step-container">
    <el-card class="step-card" shadow="hover">
      <!-- 头部 -->
      <template #header>
        <div class="step-header-wrapper">
          <div class="header-left">
            <el-page-header @back="$router.push('/dashboard')" icon="ArrowLeft">
              <template #content>
                <span class="header-title">基础信息填报</span>
              </template>
            </el-page-header>
          </div>
          <div class="header-right">
            <el-tag :type="statusType" effect="dark" size="large" round>{{ statusText }}</el-tag>
          </div>
        </div>
      </template>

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
            v-if="statusBasic === 4"
            title="审核被退回，请根据意见修改后重新提交"
            type="error"
            show-icon
            :closable="false"
            class="mb-20"
        />

        <el-form
            ref="formRef"
            :model="institutionForm"
            :rules="rules"
            label-width="100px"
            label-position="top"
            class="institution-form"
            :disabled="isLocked"
            size="large"
        >
          <!-- 使用栅格布局，大屏分两列 -->
          <el-row :gutter="40">
            <!-- 左侧列 -->
            <el-col :span="12">
              <el-form-item label="机构名称" prop="name">
                <el-input v-model="institutionForm.name" placeholder="请输入医疗机构全称">
                  <template #prefix><el-icon><OfficeBuilding /></el-icon></template>
                </el-input>
              </el-form-item>

              <el-form-item label="机构级别" prop="level">
                <el-select v-model="institutionForm.level" placeholder="请选择" style="width: 100%">
                  <template #prefix><el-icon><Medal /></el-icon></template>
                  <el-option label="三级甲等" value="三级甲等" />
                  <el-option label="三级乙等" value="三级乙等" />
                  <el-option label="二级甲等" value="二级甲等" />
                  <el-option label="二级乙等" value="二级乙等" />
                  <el-option label="一级" value="一级" />
                </el-select>
              </el-form-item>

              <el-form-item label="开放床位总数" prop="openBeds">
                <el-input-number
                    v-model="institutionForm.openBeds"
                    :min="0"
                    controls-position="right"
                    style="width: 100%"
                    class="full-width-input"
                />
              </el-form-item>

              <el-form-item label="详细地址" prop="address">
                <el-input v-model="institutionForm.address" placeholder="请输入详细地址">
                  <template #prefix><el-icon><Location /></el-icon></template>
                </el-input>
              </el-form-item>
            </el-col>

            <!-- 右侧列 -->
            <el-col :span="12">
              <el-form-item label="机构简介" prop="description">
                <el-input
                    v-model="institutionForm.description"
                    type="textarea"
                    :rows="5"
                    placeholder="请输入机构简介..."
                />
              </el-form-item>

              <el-form-item label="营业执照 / 资质证明" prop="imageUrl">
                <div class="upload-wrapper">
                  <el-upload
                      class="avatar-uploader"
                      action="http://localhost:8087/api/common/upload"
                      :show-file-list="false"
                      :on-success="handleUploadSuccess"
                      :before-upload="beforeUpload"
                      :disabled="isLocked"
                  >
                    <img
                        v-if="institutionForm.imageUrl"
                        :src="getImageSrc(institutionForm.imageUrl)"
                        class="avatar"
                    />
                    <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
                    <div class="upload-tip" v-if="!institutionForm.imageUrl">点击上传 JPG/PNG</div>
                  </el-upload>
                </div>
              </el-form-item>
            </el-col>
          </el-row>

          <el-divider />

          <!-- 底部按钮区 -->
          <div class="form-footer">
            <div v-if="!isLocked">
              <el-button type="info" icon="DocumentChecked" @click="handleSaveDraft">暂存草稿</el-button>
              <el-button type="primary" icon="Promotion" @click="handleSubmitAudit" class="submit-btn">提交审核</el-button>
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
import { ref, computed, onMounted, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, OfficeBuilding, Location, Medal, DocumentChecked, Promotion, ArrowLeft } from '@element-plus/icons-vue'
import { getInfo, updateHospitalBasicInfo, submitModule } from '@/api/api.js'

const router = useRouter()

// 数据定义
const statusBasic = ref(0)
const formRef = ref(null)
const institutionForm = reactive({
  name: '',
  description: '',
  address: '',
  level: '',
  openBeds: 0,
  imageUrl: ''
})

const rules = {
  name: [{ required: true, message: '请输入机构名称', trigger: 'blur' }],
  description: [{ required: true, message: '请输入机构简介', trigger: 'blur' }],
  address: [{ required: true, message: '请输入机构地址', trigger: 'blur' }],
  level: [{ required: true, message: '请选择机构级别', trigger: 'change' }]
}

// 计算属性
const isLocked = computed(() => [1, 2].includes(statusBasic.value))

const statusText = computed(() => {
  const map = {0: '草稿', 1: '待一审', 2: '待二审', 3: '已通过', 4: '已退回'}
  return map[statusBasic.value] || '未知'
})

const statusType = computed(() => {
  const map = {0: 'info', 1: 'warning', 2: 'warning', 3: 'success', 4: 'danger'}
  return map[statusBasic.value] || 'info'
})

// 方法
const fetchData = async () => {
  const code = localStorage.getItem('username')
  if (!code) return
  try {
    const res = await getInfo(code)
    statusBasic.value = res.statusBasic || 0
    Object.assign(institutionForm, {
      name: res.name || '',
      description: res.description || '',
      address: res.address || '',
      level: res.level || '',
      openBeds: res.openBeds || 0,
      imageUrl: res.imageUrl || ''
    })
  } catch (e) {
    console.error(e)
  }
}

const getImageSrc = (path) => {
  if (!path) return ''
  if (path.startsWith('http')) return path
  return `http://localhost:8087${path}`
}

const handleUploadSuccess = (res) => {
  institutionForm.imageUrl = res.url
  ElMessage.success('上传成功')
}

const beforeUpload = (file) => {
  const isImg = file.type === 'image/jpeg' || file.type === 'image/png'
  if (!isImg) ElMessage.error('只能上传 JPG/PNG 格式图片')
  return isImg
}

const doUpdate = () => {
  return new Promise((resolve, reject) => {
    formRef.value.validate(async (valid) => {
      if (valid) {
        try {
          const params = {
            ...institutionForm,
            medicalCode: localStorage.getItem('username')
          }
          await updateHospitalBasicInfo(params)
          resolve()
        } catch (e) {
          reject(e)
        }
      } else {
        reject('校验失败')
      }
    })
  })
}

const handleSaveDraft = () => {
  doUpdate().then(() => {
    ElMessage.success('草稿已保存')
    fetchData()
  })
}

const handleSubmitAudit = () => {
  ElMessageBox.confirm('提交后将无法修改，确定要提交吗？', '提示', {
    type: 'warning',
    confirmButtonText: '确定提交'
  }).then(() => {
    doUpdate().then(() => {
      const code = localStorage.getItem('username')
      return submitModule(code, 'basic')
    }).then(() => {
      ElMessage.success('基础信息已提交审核')
      router.push('/dashboard')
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
  background-color: #f5f7fa; /* 统一背景色 */
  min-height: calc(100vh - 40px);
}
.step-card {
  max-width: 1200px; /* 统一宽度 */
  margin: 0 auto;
  border-radius: 8px;
}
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
.mb-20 { margin-bottom: 20px; }

/* 上传样式优化 */
.upload-wrapper {
  border: 1px dashed #dcdfe6;
  border-radius: 6px;
  padding: 5px;
  width: 200px;
  height: 200px;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #fafafa;
  transition: border-color .3s;
}
.upload-wrapper:hover {
  border-color: #409eff;
}
.avatar-uploader {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}
.avatar {
  width: 190px;
  height: 190px;
  object-fit: contain;
  border-radius: 4px;
}
.avatar-uploader-icon {
  font-size: 28px;
  color: #8c939d;
  margin-bottom: 8px;
}
.upload-tip {
  font-size: 12px;
  color: #909399;
}
.form-footer {
  text-align: center;
  margin-top: 20px;
}
.submit-btn {
  padding-left: 30px;
  padding-right: 30px;
}
.full-width-input {
  width: 100% !important;
}
/* 覆盖 Input Number 的宽度 */
:deep(.el-input-number .el-input__inner) {
  text-align: left;
}
</style>