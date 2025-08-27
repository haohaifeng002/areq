// 全局变量
let currentQuestions = [];
let currentQuestionIndex = 0;
let imageMapping = {};
let isAnswerVisible = false;

// DOM 元素
const elements = {
    loading: document.getElementById('loading'),
    error: document.getElementById('error'),
    questionContent: document.getElementById('questionContent'),
    examType: document.getElementById('examType'),
    questionJump: document.getElementById('questionJump'),
    jumpBtn: document.getElementById('jumpBtn'),
    prevBtn: document.getElementById('prevBtn'),
    nextBtn: document.getElementById('nextBtn'),
    retryBtn: document.getElementById('retryBtn'),
    questionCounter: document.getElementById('questionCounter'),
    questionId: document.getElementById('questionId'),
    questionImg: document.getElementById('questionImg'),
    noImagePlaceholder: document.getElementById('noImagePlaceholder'),
    toggleAnswer: document.getElementById('toggleAnswer'),
    correctAnswer: document.getElementById('correctAnswer')
};

// CSV 解析函数
function parseCSV(csvText) {
    const lines = csvText.trim().split('\n');
    const headers = parseCSVLine(lines[0]);
    const data = [];
    
    for (let i = 1; i < lines.length; i++) {
        const values = parseCSVLine(lines[i]);
        if (values.length >= headers.length) {
            const row = {};
            headers.forEach((header, index) => {
                row[header] = values[index] || '';
            });
            data.push(row);
        } else {
            console.warn(`第 ${i + 1} 行数据字段不完整:`, lines[i]);
        }
    }
    
    return data;
}

// 解析CSV行，处理包含逗号的字段
function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    let i = 0;
    
    while (i < line.length) {
        const char = line[i];
        
        if (char === '"') {
            if (inQuotes && i + 1 < line.length && line[i + 1] === '"') {
                // 处理双引号转义
                current += '"';
                i += 2;
            } else {
                // 切换引号状态
                inQuotes = !inQuotes;
                i++;
            }
        } else if (char === ',' && !inQuotes) {
            // 字段分隔符
            result.push(current.trim());
            current = '';
            i++;
        } else {
            current += char;
            i++;
        }
    }
    
    // 添加最后一个字段
    result.push(current.trim());
    
    // 调试输出
    if (result.length < 9) {
        console.warn('CSV行解析结果字段不足:', {
            line: line.substring(0, 100) + (line.length > 100 ? '...' : ''),
            parsed: result,
            expectedFields: 9,
            actualFields: result.length
        });
    }
    
    return result;
}

// 加载图片映射
async function loadImageMapping() {
    try {
        const response = await fetch('images.csv');
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const csvText = await response.text();
        const data = parseCSV(csvText);
        
        imageMapping = {};
        data.forEach(row => {
            if (row.J && row.ImagePath) {
                imageMapping[row.J] = row.ImagePath;
            }
        });
        
        console.log('图片映射加载完成:', Object.keys(imageMapping).length, '个映射');
    } catch (error) {
        console.warn('图片映射加载失败:', error.message);
        console.warn('这通常是因为直接打开HTML文件导致的，建议使用HTTP服务器访问');
        imageMapping = {};
        
        // 显示友好的提示信息
        showImageLoadingWarning();
    }
}

// 加载题库数据
async function loadQuestions(examType = 'full') {
    try {
        showLoading();
        
        const filename = examType === 'full' ? 'full.csv' : `${examType}.csv`;
        const response = await fetch(filename);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: 无法加载文件 ${filename}`);
        }
        
        const csvText = await response.text();
        const data = parseCSV(csvText);
        
        // 过滤掉无效数据
        currentQuestions = data.filter(row => row.J && row.Q && row.T);
        
        if (currentQuestions.length === 0) {
            throw new Error('没有找到有效的题目数据');
        }
        
        currentQuestionIndex = 0;
        updateNavigationButtons();
        displayCurrentQuestion();
        hideLoading();
        
        console.log(`加载完成: ${currentQuestions.length} 道题目`);
        
    } catch (error) {
        console.error('加载题库失败:', error);
        
        let errorMessage = error.message;
        if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
            errorMessage = '无法加载文件。请使用HTTP服务器访问此页面，或检查文件是否存在。';
        }
        
        showError(errorMessage);
    }
}

// 显示当前题目
function displayCurrentQuestion() {
    if (currentQuestions.length === 0) return;
    
    const question = currentQuestions[currentQuestionIndex];
    
    // 更新题目计数
    elements.questionCounter.textContent = `第 ${currentQuestionIndex + 1} 题 / 共 ${currentQuestions.length} 题`;
    elements.questionId.textContent = question.J || '';
    
    // 更新题目元信息
    const chapterInfo = document.querySelector('.chapter-info');
    const categoryInfo = document.querySelector('.category-info');
    chapterInfo.textContent = question.P || '';
    categoryInfo.textContent = question.I || '';
    
    // 更新题目内容
    document.querySelector('.question-title').textContent = question.Q || '';
    document.querySelector('.question-body').textContent = ''; // 如果有额外内容可以在这里显示
    
    // 更新选项
    document.getElementById('optionA').textContent = question.A || '';
    document.getElementById('optionB').textContent = question.B || '';
    document.getElementById('optionC').textContent = question.C || '';
    document.getElementById('optionD').textContent = question.D || '';
    
    // 更新正确答案
    elements.correctAnswer.textContent = question.T || '';
    
    // 处理图片
    displayQuestionImage(question.J);
    
    // 重置答案显示状态
    hideAnswer();
    
    // 更新跳转输入框的最大值
    elements.questionJump.max = currentQuestions.length;
}

// 显示题目图片
function displayQuestionImage(questionId) {
    const imagePath = imageMapping[questionId];
    
    if (imagePath) {
        elements.questionImg.src = imagePath;
        elements.questionImg.classList.remove('hidden');
        elements.noImagePlaceholder.classList.add('hidden');
        
        // 图片加载失败处理
        elements.questionImg.onerror = function() {
            console.warn(`图片加载失败: ${imagePath}`);
            elements.questionImg.classList.add('hidden');
            elements.noImagePlaceholder.classList.remove('hidden');
        };
    } else {
        elements.questionImg.classList.add('hidden');
        elements.noImagePlaceholder.classList.remove('hidden');
    }
}

// 导航到指定题目
function navigateToQuestion(index) {
    if (index >= 0 && index < currentQuestions.length) {
        currentQuestionIndex = index;
        displayCurrentQuestion();
        updateNavigationButtons();
    }
}

// 更新导航按钮状态
function updateNavigationButtons() {
    elements.prevBtn.disabled = currentQuestionIndex === 0;
    elements.nextBtn.disabled = currentQuestionIndex === currentQuestions.length - 1;
}

// 显示/隐藏答案
function toggleAnswer() {
    if (isAnswerVisible) {
        hideAnswer();
    } else {
        showAnswer();
    }
}

function showAnswer() {
    document.querySelector('.correct-answer').style.display = 'block';
    elements.toggleAnswer.textContent = '隐藏答案';
    isAnswerVisible = true;
}

function hideAnswer() {
    document.querySelector('.correct-answer').style.display = 'none';
    elements.toggleAnswer.textContent = '显示答案';
    isAnswerVisible = false;
}

// UI 状态管理
function showLoading() {
    elements.loading.classList.remove('hidden');
    elements.error.classList.add('hidden');
    elements.questionContent.classList.add('hidden');
}

function hideLoading() {
    elements.loading.classList.add('hidden');
    elements.questionContent.classList.remove('hidden');
}

function showError(message) {
    elements.loading.classList.add('hidden');
    elements.questionContent.classList.add('hidden');
    elements.error.classList.remove('hidden');
    elements.error.querySelector('p').textContent = message || '加载失败，请检查网络连接或数据文件';
}

// 显示图片加载警告
function showImageLoadingWarning() {
    // 创建警告提示条
    const warningBar = document.createElement('div');
    warningBar.id = 'imageWarning';
    warningBar.style.cssText = `
        background: #fff3cd;
        color: #856404;
        padding: 10px 20px;
        border: 1px solid #ffeaa7;
        border-radius: 4px;
        margin-bottom: 15px;
        font-size: 14px;
        display: flex;
        align-items: center;
        gap: 10px;
    `;
    
    warningBar.innerHTML = `
        <span>⚠️</span>
        <span>图片功能可能无法正常工作。建议使用HTTP服务器访问此页面以获得完整功能。</span>
        <button onclick="this.parentElement.style.display='none'" style="
            background: none;
            border: 1px solid #856404;
            color: #856404;
            padding: 2px 8px;
            border-radius: 2px;
            cursor: pointer;
            font-size: 12px;
        ">关闭</button>
    `;
    
    // 插入到controls后面
    const controls = document.querySelector('.controls');
    controls.parentNode.insertBefore(warningBar, controls.nextSibling);
}

// 事件监听器
function initEventListeners() {
    // 题库类型选择
    elements.examType.addEventListener('change', (e) => {
        loadQuestions(e.target.value);
    });
    
    // 题目跳转
    elements.jumpBtn.addEventListener('click', () => {
        const questionNumber = parseInt(elements.questionJump.value);
        if (questionNumber >= 1 && questionNumber <= currentQuestions.length) {
            navigateToQuestion(questionNumber - 1);
            elements.questionJump.value = '';
        } else {
            alert(`请输入1到${currentQuestions.length}之间的题目序号`);
        }
    });
    
    // 输入框回车事件
    elements.questionJump.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            elements.jumpBtn.click();
        }
    });
    
    // 导航按钮
    elements.prevBtn.addEventListener('click', () => {
        if (currentQuestionIndex > 0) {
            navigateToQuestion(currentQuestionIndex - 1);
        }
    });
    
    elements.nextBtn.addEventListener('click', () => {
        if (currentQuestionIndex < currentQuestions.length - 1) {
            navigateToQuestion(currentQuestionIndex + 1);
        }
    });
    
    // 重试按钮
    elements.retryBtn.addEventListener('click', () => {
        loadQuestions(elements.examType.value);
    });
    
    // 显示/隐藏答案
    elements.toggleAnswer.addEventListener('click', toggleAnswer);
    
    // 键盘快捷键
    document.addEventListener('keydown', (e) => {
        // 避免在输入框中触发快捷键
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') {
            return;
        }
        
        switch(e.key) {
            case 'ArrowLeft':
            case 'a':
            case 'A':
                if (currentQuestionIndex > 0) {
                    navigateToQuestion(currentQuestionIndex - 1);
                }
                e.preventDefault();
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                if (currentQuestionIndex < currentQuestions.length - 1) {
                    navigateToQuestion(currentQuestionIndex + 1);
                }
                e.preventDefault();
                break;
            case ' ':
            case 's':
            case 'S':
                toggleAnswer();
                e.preventDefault();
                break;
        }
    });
}

// 初始化应用程序
async function initApp() {
    try {
        console.log('正在初始化应用程序...');
        
        // 初始化事件监听器
        initEventListeners();
        
        // 加载图片映射
        await loadImageMapping();
        
        // 加载默认题库
        await loadQuestions('full');
        
        console.log('应用程序初始化完成');
        
    } catch (error) {
        console.error('应用程序初始化失败:', error);
        showError('应用程序初始化失败，请刷新页面重试');
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', initApp);

// 处理页面可见性变化（优化性能）
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        // 页面隐藏时可以暂停一些操作
        console.log('页面已隐藏');
    } else {
        // 页面重新可见时恢复操作
        console.log('页面重新可见');
    }
});

// 错误处理
window.addEventListener('error', (e) => {
    console.error('JavaScript错误:', e.error);
});

window.addEventListener('unhandledrejection', (e) => {
    console.error('未处理的Promise拒绝:', e.reason);
});

// 导出函数供调试使用
window.debugApp = {
    currentQuestions,
    currentQuestionIndex,
    imageMapping,
    loadQuestions,
    navigateToQuestion,
    toggleAnswer
};