// ==UserScript==
// @name         喵脚本·校友邦日志/周志批阅助手
// @namespace    https://www.xybsyw.com/
// @version      1.1.0
// @description  校友邦实习日志/周志批阅助手
// @author       iami233
// @homepage     https://github.com/5ime/MiaoReviewer
// @supportURL   https://github.com/5ime/MiaoReviewer/issues
// @license      GPL-3.0
// @match        https://*.xybsyw.com/*
// @run-at       document-start
// ==/UserScript==

(function() {
    'use strict';

    const TARGET_HASH = "#/dailyBlogsReview?blogType=1";
    const BASE_PATH = /^\/(index\.html)?$/.test(window.location.pathname) ? window.location.pathname : "/index.html";
    const TARGET_URL = window.location.origin + BASE_PATH + TARGET_HASH;

    // 按 hash 路由判断，不比较整条 URL：有无 index.html、www/m 子域、参数顺序都不影响
    function isTargetPage() {
        const [path, query] = window.location.hash.replace(/^#/, "").split("?");
        if (path !== "/dailyBlogsReview") return false;
        const blogType = new URLSearchParams(query || "").get("blogType");
        return (blogType || "1") === "1";
    }

    // 批阅分数区间
    const SCORE_MIN = 94;
    const SCORE_MAX = 99;

    let totalStudents = 0;
    let totalBlogs = 0;
    let currentStudentName = "";

    const commentList = [
        "本周岗位实习表现认真负责，能够严格遵守工作纪律，按时完成各项任务，在实践中展现出较强的执行力与责任意识。希望继续保持良好的工作状态，在岗位锻炼中不断提升专业能力！",
        "你在本周实习过程中适应能力较强，能够较快熟悉岗位职责，并将所学知识积极运用到实际工作中，整体表现稳步提升。期待你持续积累经验，在实践中取得更大进步！",
        "本周实习态度积极，工作中主动请教、勤于学习，面对新任务能够保持耐心与细致，展现出良好的职业素养。希望下阶段进一步增强独立处理问题的能力！",
        "从本周实习情况来看，你能够认真对待每一项工作内容，注重总结经验并及时改进不足，体现出较强的成长意识。继续保持这种踏实作风，未来会有更出色的表现！",
        "本周岗位实践中，你工作效率较高，任务推进有条理，具备较好的团队协作精神和岗位适应能力。建议继续拓宽实践深度，不断强化自身综合职业能力！",
        "本周实习期间表现稳定，能够服从安排、认真履职，对工作流程逐步掌握并能较好完成岗位要求。希望你在今后的实习中更加注重细节，进一步提升工作质量！",
        "你在本周岗位实习中展现出较强的学习热情和责任担当，面对工作任务能够积极投入并认真完成，整体表现值得肯定。继续努力，争取在专业技能上实现新的突破！",
        "本周实习表现突出，能够主动参与工作、善于沟通协作，并在实践中不断积累经验。希望你继续保持进取心，在后续岗位锻炼中持续完善自身能力结构！",
        "本周岗位实习中，你展现出良好的职业态度和执行能力，能够认真完成各项工作任务，并积极融入团队环境。期待你继续提升实践技能，取得更加优异的表现！",
        "你在本周实习中工作认真细致，能够及时完成岗位任务，并在实践过程中不断提升自身业务水平。希望后续继续保持学习动力，增强综合岗位胜任力！",
        "本周实习状态良好，能够主动承担工作任务，面对挑战时保持积极态度，体现出较好的成长潜力。希望你不断加强实践总结，持续优化工作方法！",
        "通过本周岗位实践，你对工作内容的理解更加深入，能够较好完成日常任务，展现出较强的责任感。继续保持踏实作风，未来将收获更多成长！",
        "本周实习过程中表现出较高的工作热情，能够积极参与岗位工作，并不断学习新知识提升自我。希望你在今后的实践中进一步增强创新意识！",
        "你本周在实习岗位上表现稳定，能够遵守规章制度，认真履行职责，在工作中展现出良好的职业精神。继续努力，在实践历练中不断突破自我！",
        "本周岗位实习任务完成情况较好，工作态度端正，执行过程细致认真，能够较快适应工作节奏。建议继续加强独立思考能力，提升综合实战水平！",
        "你在本周实习中表现出较强的责任意识和团队合作精神，能够积极配合同事完成工作任务，整体表现令人满意。期待你在未来实习中更加成熟稳健！",
        "本周实习工作开展顺利，你能够主动学习岗位技能，认真对待每项工作安排，并不断提升自身适应能力。保持这种积极状态，你会取得更大进步！",
        "从本周实习表现来看，你工作踏实认真，能够及时总结经验、发现不足，并不断完善自身工作方式。希望你继续保持成长节奏，提升职业竞争力！",
        "本周岗位实践中，你能够较好平衡学习与工作任务，表现出良好的时间管理能力和岗位责任感。继续保持专注，在实践中不断强化专业素养！",
        "你在本周实习期间整体表现优秀，工作推进积极主动，任务执行规范有序，体现出良好的职业发展潜力。希望未来继续努力，在岗位实践中实现更全面成长！",
        "本周实训态度端正，能够主动投入岗位工作，对安排任务执行到位，整体表现稳定。希望继续提升实践深度，在岗位历练中不断增强专业本领！",
        "你本周在岗位实践中展现出良好的执行能力和学习意识，能够认真完成工作内容，并积极适应工作节奏。继续保持努力，将会取得更大成长！",
        "本周实习表现较为扎实，能够较好履行岗位职责，工作中认真细致，责任心较强。建议进一步提升工作主动性，不断优化自身能力结构！",
        "你在本周岗位工作中保持良好状态，能够按要求推进工作任务，面对问题时态度积极。希望后续继续加强总结反思，提升综合实践水平！",
        "本周实习过程中表现出较强的职业素养，工作认真负责，执行规范，整体表现值得肯定。期待你持续精进，在岗位中积累更多宝贵经验！",
        "本周岗位实践中，你能够认真落实工作任务，工作态度积极，学习能力较强。建议继续加强独立分析与处理问题能力，实现更高层次提升！",
        "你在本周实习期间表现稳健，能够较快进入工作状态，认真完成岗位安排。继续保持良好习惯，在实践锻炼中不断提升核心竞争力！",
        "本周工作开展较为顺利，你能够积极面对岗位任务，展现出较好的责任担当。希望未来进一步增强细节把控能力，使工作成果更加完善！",
        "本周岗位实习中表现良好，能够服从管理、主动学习，并在工作中持续提升自我。继续保持积极态度，未来成长空间广阔！",
        "你本周整体实习表现优秀，工作推进效率较高，岗位适应能力较强。希望继续保持成长势头，在实践中不断实现自我突破！",
        "本周工作态度端正，能够严格要求自己，认真完成各项任务安排。希望持续提升专业技能，在岗位历练中不断积累经验、完善自我！",
        "你在本周岗位实践中展现出较强的责任感与执行力，工作中认真细致，整体表现较为突出。期待你继续努力，争取更大进步！",
        "本周实习中能够较好完成岗位职责，对工作任务保持较高专注度，体现出较好的职业发展潜力。希望进一步提升综合能力水平！",
        "本周岗位表现稳定，能够积极参与工作实践，并在任务执行过程中不断提升自身能力。继续保持学习状态，将有助于未来职业发展！",
        "你在本周实习工作中认真负责，工作推进有序，能够较好适应岗位环境。希望未来继续保持进取意识，实现更全面成长！",
        "本周岗位任务完成质量较高，工作态度认真，具备较强的团队协作意识。建议持续深化实践经验，不断增强职业综合素养！",
        "你在本周实习过程中表现积极，工作中能够主动承担任务并认真落实。继续保持良好的职业态度，未来表现值得期待！",
        "本周岗位锻炼中，你能够认真完成工作内容，工作作风扎实，整体表现稳中有进。希望进一步提升岗位技能，实现更高质量发展！",
        "本周实习表现较为优秀，能够高效推进工作任务，具备良好的学习能力与岗位适应能力。继续保持努力，未来可期！",
        "你在本周岗位工作中展现出较强的责任意识与执行能力，整体表现稳定。建议持续加强专业实践能力，不断提高岗位胜任水平！"
    ];

    document.addEventListener('keydown', function(e) {
        if (e.altKey && e.key === '1') {
            e.preventDefault();

            console.clear();
            console.log("======================================");
            console.log("实习批阅快捷助手已启动");
            console.log("目标页面：" + TARGET_URL);
            console.log("快捷键：Alt + 1");
            console.log("======================================");

            if (!isTargetPage()) {
                console.log("当前页面非目标页，正在跳转...");
                window.location.href = TARGET_URL;
                setTimeout(() => startFullAutoReview(), 2500);
                return;
            }

            startFullAutoReview();
        }
    });

    async function startFullAutoReview() {
        console.log("开始全自动批阅流程...");
        await delay(1500);

        while (true) {
            const hasStudent = await enterPendingAndOpenStudent();

            if (!hasStudent) {
                console.log("======================================");
                console.log("全部批阅任务完成");
                console.log("累计批阅学生：" + totalStudents);
                console.log("累计批阅周记：" + totalBlogs);
                console.log("======================================");
                alert(`批阅完成！\n学生总数：${totalStudents}\n周记总数：${totalBlogs}`);
                break;
            }

            await reviewCurrentStudentAllBlogs();
            await closeCurrentStudentPanel();
        }
    }

    async function enterPendingAndOpenStudent() {
        console.log("进入待批阅列表...");

        const tabList = document.querySelectorAll('.tabs_warp li div');

        for (let tab of tabList) {
            if (tab.textContent.trim().includes('待批阅')) {
                tab.click();
                console.log("已切换至待批阅标签");
                break;
            }
        }

        await delay(1200);

        const rows = document.querySelectorAll('tr.el-table__row:not(.is-hidden)');

        console.log(`当前待批阅学生数量：${rows.length}`);

        if (rows.length === 0) {
            return false;
        }

        const firstRow = rows[0];

        currentStudentName = "";
        const nameDom = firstRow.querySelector('.name.hover_link');
        if (nameDom) {
            currentStudentName = nameDom.textContent.trim();
        }

        console.log(`准备批阅学生：${currentStudentName}`);

        const buttons = firstRow.querySelectorAll('button');

        for (let btn of buttons) {
            if (btn.textContent.trim().includes('去批阅')) {
                btn.click();
                console.log(`已打开 ${currentStudentName} 的批阅页面`);
                break;
            }
        }

        totalStudents++;

        await delay(1800);

        return true;
    }

    async function reviewCurrentStudentAllBlogs() {
        console.log(`开始批阅学生【${currentStudentName}】全部周记`);

        let studentBlogCount = 0;

        while (true) {
            const passBtn = document.querySelector('#pass');

            if (!passBtn) {
                console.log(`学生【${currentStudentName}】批阅完成，共批阅 ${studentBlogCount} 篇`);
                break;
            }

            studentBlogCount++;
            totalBlogs++;

            console.log("--------------------------------------");
            console.log(`当前学生：${currentStudentName}`);
            console.log(`当前第 ${studentBlogCount} 篇周记`);
            console.log(`累计总批阅篇数：${totalBlogs}`);

            await reviewSingleBlog(studentBlogCount);

            await delay(1000);
        }
    }

    async function reviewSingleBlog(blogIndex) {
        const passBtn = document.querySelector('#pass');

        if (passBtn) {
            passBtn.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
            passBtn.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
            console.log(`第 ${blogIndex} 篇：已打开审批窗口`);
        }

        await delay(500);

        const randomScore = Math.floor(Math.random() * (SCORE_MAX - SCORE_MIN + 1)) + SCORE_MIN;
        const scoreInput = document.querySelector('.review_box input[placeholder="分数"]');

        if (scoreInput) {
            scoreInput.value = randomScore;
            scoreInput.dispatchEvent(new Event('input', { bubbles: true }));
            scoreInput.dispatchEvent(new Event('change', { bubbles: true }));
            console.log(`第 ${blogIndex} 篇：已填写分数 ${randomScore}`);
        }

        await delay(300);

        const textarea = document.querySelector('.review_box textarea.el-textarea__inner');

        if (textarea) {
            const randomComment = commentList[Math.floor(Math.random() * commentList.length)];
            textarea.value = randomComment;
            textarea.dispatchEvent(new Event('input', { bubbles: true }));
            textarea.dispatchEvent(new Event('change', { bubbles: true }));
            console.log(`第 ${blogIndex} 篇：已填写评语`);
            console.log(`评语内容：${randomComment}`);
        }

        await delay(400);

        const confirmBtns = document.querySelectorAll('button');

        for (let btn of confirmBtns) {
            if (btn.textContent.trim() === '确认通过') {
                btn.click();
                console.log(`第 ${blogIndex} 篇：已提交成功`);
                break;
            }
        }

        await delay(800);
    }

    async function closeCurrentStudentPanel() {
        console.log(`准备关闭学生【${currentStudentName}】面板`);

        await delay(1000);

        const closeBtn = document.querySelector('.drawer-body .close_panel');

        if (closeBtn) {
            closeBtn.click();
            console.log(`学生【${currentStudentName}】面板已关闭`);
        } else {
            console.log("未找到关闭按钮");
        }

        console.log("返回待批阅列表，继续下一位学生...");
        console.log("======================================");

        await delay(1200);
    }

    function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

})();