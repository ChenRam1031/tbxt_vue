import config from './config.js'

// 通用请求函数 (保持不变)
async function request(url, options = {}) {
    const fullUrl = url.startsWith('http') ? url : `${config.baseUrl}${url}`

    try {
        const response = await fetch(fullUrl, {
            headers: {
                // 默认 Content-Type，可以被 options.headers 覆盖
                'Content-Type': 'application/x-www-form-urlencoded',
                ...options.headers
            },
            ...options
        })

        if (!response.ok) {
            // 优化：返回更详细的错误信息
            const errorData = await response.text(); // 尝试读取文本内容
            console.error(`HTTP error! status: ${response.status}`, errorData);
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        // 假设所有成功的响应都是 JSON
        return await response.json();
    } catch (error) {
        console.error('Request failed:', error);
        throw error;
    }
}

// GET请求模板 (保持不变)
export function get(url, params = {}) {
    const queryString = new URLSearchParams(params).toString()
    const fullUrl = queryString ? `${url}?${queryString}` : url

    return request(fullUrl, {
        method: 'GET'
    })
}

/**
 * ✅ 核心修复：改造 POST 函数
 * 让它能接收第三个参数 config，并把里面的 headers 传给底层的 request 函数
 */
export function post(url, data = {}, config = {}) {
    // 如果 URL 已经带了参数，就不处理 data 了
    if (url.includes('?')) {
        return request(url, {
            method: 'POST',
            ...config // 直接把 headers 等配置传进去
        });
    }

    // 如果 URL 没带参数，处理 data
    const formData = new URLSearchParams();
    for (const key in data) {
        if (Object.prototype.hasOwnProperty.call(data, key)) {
            formData.append(key, data[key]);
        }
    }

    return request(url, {
        method: 'POST',
        body: formData,
        ...config // 把 headers 等配置传进去
    });
}


// JSON格式的POST请求 (也加上 config)
export function postJson(url, data = {}, config = {}) {
    return request(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...config.headers // 合并传入的 headers
        },
        body: JSON.stringify(data),
        ...config
    })
}

export default {
    get,
    post,
    postJson
}