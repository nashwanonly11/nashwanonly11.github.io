/* =============================================================================
   ملف البرمجة الرئيسي (script.js) - موقع NASHWAN CODE
   يدير: الإعدادات، تبديل اللغة والوضع الليلي، الأنيميشن، نافذة الكود،
   مزامنة مستودعات GitHub، ربط لوحة تحكم Sveltia CMS، ونموذج التواصل.
   ============================================================================= */

document.addEventListener('DOMContentLoaded', () => {
    /* =====================================================================
       1. الإعدادات المركزية للموقع (عدّل بياناتك هنا بسهولة)
       ===================================================================== */
    const SITE_CONFIG = {
        githubUsername: 'nashwanonly11',
        email: 'nashwanonly11@gmail.com',
        domain: 'https://nashwancode.me',
        maxVisibleRepos: 9,
        excludedRepos: ['crepto'],
        typewriterPhrases: {
            ar: [
                'مطور برمجيات وتطبيقات حديثة',
                'مهندس واجهات ويب وتطبيقات موبايل',
                'مطور أنظمة سطح مكتب بـ Electron',
                'أبني حلولاً رقمية سريعة وعصرية'
            ],
            en: [
                'Software & Modern App Developer',
                'Web & Mobile Interface Engineer',
                'Desktop App Developer with Electron',
                'Building Fast & Modern Digital Solutions'
            ]
        }
    };

    /* =====================================================================
       2. استدعاء قاموس الترجمة من الملف المستقل (translations.js)
       ===================================================================== */
    const TRANSLATIONS = window.TRANSLATIONS || { ar: {}, en: {} };

    /* =====================================================================
       3. حالة التطبيق والمتغيرات المشتركة (App State)
       ===================================================================== */
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const state = {
        lang: localStorage.getItem('site_lang') || 'ar',
        theme: localStorage.getItem('site_theme') || 'dark',
        allRepos: [],
        cmsProjects: [],
        activeFilter: 'ALL',
        searchQuery: '',
        typewriterTimer: null
    };

    const langColors = {
        JavaScript: '#f1e05a',
        TypeScript: '#3178c6',
        HTML: '#e34c26',
        CSS: '#563d7c',
        Dart: '#00B4AB',
        'C++': '#f34b7d',
        Java: '#b07219',
        PHP: '#4F5D95',
        Python: '#3572A5',
        Shell: '#89e051'
    };

    const t = (key) => (TRANSLATIONS[state.lang] && TRANSLATIONS[state.lang][key]) || key;

    /* =====================================================================
       4. إدارة الوضع الليلي والنهاري (Theme Manager)
       ===================================================================== */
    const themeToggle = document.getElementById('theme-toggle');
    const themeIcon = document.getElementById('theme-icon');

    function applyTheme(theme) {
        state.theme = theme;
        const html = document.documentElement;
        if (theme === 'dark') {
            html.classList.add('dark');
            if (themeIcon) themeIcon.className = 'fa-solid fa-sun text-sm';
        } else {
            html.classList.remove('dark');
            if (themeIcon) themeIcon.className = 'fa-solid fa-moon text-sm';
        }
        try { localStorage.setItem('site_theme', theme); } catch (_) {}
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            applyTheme(state.theme === 'dark' ? 'light' : 'dark');
        });
    }

    /* =====================================================================
       5. إدارة تبديل اللغة العربية / الإنكليزية (Language Switcher)
       ===================================================================== */
    const langToggle = document.getElementById('lang-toggle');
    const langToggleLabel = document.getElementById('lang-toggle-label');

    function applyLanguage(lang, animate = false) {
        state.lang = lang;
        const html = document.documentElement;

        if (animate) document.body.classList.add('lang-switching');

        setTimeout(() => {
            html.lang = lang;
            html.dir = lang === 'ar' ? 'rtl' : 'ltr';
            document.body.classList.toggle('font-ar', lang === 'ar');
            document.body.classList.toggle('font-en', lang === 'en');
            document.title = t('pageTitle');

            if (langToggleLabel) {
                langToggleLabel.textContent = lang === 'ar' ? 'EN' : 'AR';
            }

            document.querySelectorAll('[data-i18n]').forEach(el => {
                const key = el.getAttribute('data-i18n');
                if (TRANSLATIONS[lang][key]) el.textContent = TRANSLATIONS[lang][key];
            });

            document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
                const key = el.getAttribute('data-i18n-placeholder');
                if (TRANSLATIONS[lang][key]) el.setAttribute('placeholder', TRANSLATIONS[lang][key]);
            });

            try { localStorage.setItem('site_lang', lang); } catch (_) {}

            startHeroTypewriter();
            renderRepoFilters();
            renderRepos();
            if (state.cmsProjects.length > 0) renderCMSProjects();

            if (animate) document.body.classList.remove('lang-switching');
        }, animate ? 150 : 0);
    }

    if (langToggle) {
        langToggle.addEventListener('click', () => {
            applyLanguage(state.lang === 'ar' ? 'en' : 'ar', true);
        });
    }

    /* =====================================================================
       6. قائمة الهاتف المنسدلة (Mobile Navigation)
       ===================================================================== */
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileMenuIcon = document.getElementById('mobile-menu-icon');

    if (mobileMenuBtn && mobileMenu) {
        mobileMenuBtn.addEventListener('click', () => {
            const isHidden = mobileMenu.classList.toggle('hidden');
            if (mobileMenuIcon) {
                mobileMenuIcon.className = isHidden ? 'fa-solid fa-bars text-sm' : 'fa-solid fa-xmark text-sm';
            }
        });

        document.querySelectorAll('.mobile-link').forEach(link => {
            link.addEventListener('click', () => {
                mobileMenu.classList.add('hidden');
                if (mobileMenuIcon) mobileMenuIcon.className = 'fa-solid fa-bars text-sm';
            });
        });
    }

    /* =====================================================================
       7. تأثير الكتابة والمسح الآلي في الهيرو (Hero Typewriter)
       ===================================================================== */
    const typewriterEl = document.getElementById('typewriter-text');

    function startHeroTypewriter() {
        if (!typewriterEl) return;
        if (state.typewriterTimer) {
            clearTimeout(state.typewriterTimer);
            state.typewriterTimer = null;
        }

        const phrases = SITE_CONFIG.typewriterPhrases[state.lang] || SITE_CONFIG.typewriterPhrases.ar;
        if (prefersReducedMotion) {
            typewriterEl.textContent = phrases[0];
            return;
        }

        let phraseIdx = 0;
        let charIdx = 0;
        let isDeleting = false;

        function tick() {
            const current = phrases[phraseIdx];
            if (!isDeleting) {
                charIdx++;
                typewriterEl.textContent = current.slice(0, charIdx);
                if (charIdx === current.length) {
                    isDeleting = true;
                    state.typewriterTimer = setTimeout(tick, 1800);
                    return;
                }
                state.typewriterTimer = setTimeout(tick, 65);
            } else {
                charIdx--;
                typewriterEl.textContent = current.slice(0, charIdx);
                if (charIdx === 0) {
                    isDeleting = false;
                    phraseIdx = (phraseIdx + 1) % phrases.length;
                    state.typewriterTimer = setTimeout(tick, 360);
                    return;
                }
                state.typewriterTimer = setTimeout(tick, 35);
            }
        }

        typewriterEl.textContent = '';
        state.typewriterTimer = setTimeout(tick, 250);
    }

    /* =====================================================================
       8. تأثير كتابة الكود والإمالة ثلاثية الأبعاد في نافذة VS Code
       ===================================================================== */
    function initVSCodeWindow() {
        const codeTarget = document.getElementById('typed-code');
        const codeTokens = [
            { text: 'const ', cls: 'text-purple-400' },
            { text: 'developer', cls: 'text-cyan-300' },
            { text: ' = {\n', cls: 'text-slate-300' },
            { text: '  name', cls: 'text-indigo-300' },
            { text: ': ', cls: 'text-slate-400' },
            { text: '"Nashwan Salman"', cls: 'text-emerald-400' },
            { text: ',\n', cls: 'text-slate-400' },
            { text: '  brand', cls: 'text-indigo-300' },
            { text: ': ', cls: 'text-slate-400' },
            { text: '"NASHWAN CODE"', cls: 'text-emerald-400' },
            { text: ',\n', cls: 'text-slate-400' },
            { text: '  domain', cls: 'text-indigo-300' },
            { text: ': ', cls: 'text-slate-400' },
            { text: '"nashwancode.me"', cls: 'text-amber-300' },
            { text: ',\n', cls: 'text-slate-400' },
            { text: '  stack', cls: 'text-indigo-300' },
            { text: ': [\n', cls: 'text-slate-400' },
            { text: '    "React"', cls: 'text-emerald-400' },
            { text: ', ', cls: 'text-slate-400' },
            { text: '"Flutter"', cls: 'text-emerald-400' },
            { text: ', ', cls: 'text-slate-400' },
            { text: '"Electron"', cls: 'text-emerald-400' },
            { text: ',\n', cls: 'text-slate-400' },
            { text: '    "Tailwind"', cls: 'text-emerald-400' },
            { text: ', ', cls: 'text-slate-400' },
            { text: '"Capacitor"', cls: 'text-emerald-400' },
            { text: ', ', cls: 'text-slate-400' },
            { text: '"SQL"\n', cls: 'text-emerald-400' },
            { text: '  ],\n', cls: 'text-slate-400' },
            { text: '  build', cls: 'text-cyan-300' },
            { text: ': () => ', cls: 'text-purple-400' },
            { text: '"Clean & Fast Apps"\n', cls: 'text-emerald-400' },
            { text: '};', cls: 'text-slate-300' }
        ];

        if (codeTarget) {
            if (prefersReducedMotion) {
                codeTarget.innerHTML = codeTokens.map(tk => `<span class="${tk.cls}">${tk.text}</span>`).join('');
            } else {
                let tokenIdx = 0;
                let charIdx = 0;
                let currentSpan = null;

                function typeCode() {
                    if (tokenIdx >= codeTokens.length) return;
                    const tk = codeTokens[tokenIdx];
                    if (charIdx === 0) {
                        currentSpan = document.createElement('span');
                        currentSpan.className = tk.cls;
                        codeTarget.appendChild(currentSpan);
                    }
                    currentSpan.textContent += tk.text[charIdx];
                    charIdx++;
                    if (charIdx >= tk.text.length) {
                        tokenIdx++;
                        charIdx = 0;
                    }
                    setTimeout(typeCode, 18);
                }
                setTimeout(typeCode, 450);
            }
        }

        const tiltCard = document.getElementById('vscode-tilt');
        if (tiltCard && !prefersReducedMotion) {
            tiltCard.addEventListener('mousemove', (e) => {
                const rect = tiltCard.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width - 0.5;
                const y = (e.clientY - rect.top) / rect.height - 0.5;
                tiltCard.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`;
            });
            tiltCard.addEventListener('mouseleave', () => {
                tiltCard.style.transform = 'rotateY(0deg) rotateX(0deg)';
            });
        }
    }

    /* =====================================================================
       9. إضاءة Spotlight + شريط التمرير + الظهور عند التمرير
       ===================================================================== */
    function attachSpotlight(root = document) {
        root.querySelectorAll('.spotlight-card').forEach(card => {
            if (card.dataset.spotlightBound) return;
            card.dataset.spotlightBound = '1';
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
                card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
            });
        });
    }

    const scrollProgress = document.getElementById('scroll-progress');
    const navLinks = document.querySelectorAll('.nav-link[data-section]');
    const sections = Array.from(navLinks)
        .map(link => document.getElementById(link.dataset.section))
        .filter(Boolean);

    function handleScroll() {
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        if (scrollProgress && docHeight > 0) {
            scrollProgress.style.width = `${Math.min(100, (scrollTop / docHeight) * 100)}%`;
        }

        let activeId = 'home';
        const offset = scrollTop + 160;
        sections.forEach(sec => {
            if (sec.offsetTop <= offset) activeId = sec.id;
        });
        navLinks.forEach(link => {
            link.classList.toggle('active', link.dataset.section === activeId);
        });
    }

    window.addEventListener('scroll', handleScroll, { passive: true });

    function initScrollReveal() {
        const revealEls = document.querySelectorAll('.reveal');
        if (prefersReducedMotion || !('IntersectionObserver' in window)) {
            revealEls.forEach(el => el.classList.add('is-visible'));
            return;
        }
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });

        revealEls.forEach(el => observer.observe(el));
    }

    /* =====================================================================
       10. جلب وعرض مستودعات GitHub مع البحث والفلترة
       ===================================================================== */
    const reposGrid = document.getElementById('repos-grid');
    const repoFiltersEl = document.getElementById('repo-filters');
    const repoSearchInput = document.getElementById('repo-search');

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    async function fetchGitHubRepos() {
        try {
            const url = `https://api.github.com/users/${SITE_CONFIG.githubUsername}/repos?sort=updated&per_page=100`;
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const data = await response.json();
            const excluded = SITE_CONFIG.excludedRepos.map(name => name.toLowerCase());

            state.allRepos = data
                .filter(repo => !repo.fork && !excluded.includes((repo.name || '').toLowerCase()))
                .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

            renderRepoFilters();
            renderRepos();
        } catch (err) {
            console.error('GitHub API Error:', err);
            if (reposGrid) {
                reposGrid.innerHTML = `
                    <div class="col-span-full p-8 rounded-2xl bg-white dark:bg-[#0d1322]/80 border border-slate-200 dark:border-white/[0.08] text-center space-y-4">
                        <div class="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto text-xl">
                            <i class="fa-solid fa-triangle-exclamation"></i>
                        </div>
                        <p class="text-sm font-semibold text-slate-600 dark:text-slate-300">${escapeHtml(t('repos.error'))}</p>
                        <a href="https://github.com/${SITE_CONFIG.githubUsername}?tab=repositories" target="_blank" rel="noopener noreferrer"
                           class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors">
                            <i class="fa-brands fa-github"></i>
                            <span>${escapeHtml(t('repos.openGithub'))}</span>
                        </a>
                    </div>
                `;
            }
        }
    }

    function renderRepoFilters() {
        if (!repoFiltersEl) return;
        const languages = [...new Set(state.allRepos.map(r => r.language).filter(Boolean))];
        const filters = ['ALL', ...languages];

        repoFiltersEl.innerHTML = filters.map(lang => {
            const isActive = state.activeFilter === lang;
            const label = lang === 'ALL' ? t('repos.all') : lang;
            const activeClasses = isActive
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/25'
                : 'bg-white dark:bg-[#0d1322] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/[0.08] hover:border-indigo-500/50';
            return `
                <button type="button" data-filter="${escapeHtml(lang)}"
                    class="repo-filter-btn px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${activeClasses}">
                    ${escapeHtml(label)}
                </button>
            `;
        }).join('');

        repoFiltersEl.querySelectorAll('.repo-filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                state.activeFilter = btn.getAttribute('data-filter') || 'ALL';
                renderRepoFilters();
                renderRepos();
            });
        });
    }

    function renderRepos() {
        if (!reposGrid || state.allRepos.length === 0) return;

        const query = state.searchQuery.trim().toLowerCase();
        const filtered = state.allRepos.filter(repo => {
            const matchesLang = state.activeFilter === 'ALL' || repo.language === state.activeFilter;
            const matchesQuery = !query ||
                (repo.name || '').toLowerCase().includes(query) ||
                (repo.description || '').toLowerCase().includes(query) ||
                (repo.language || '').toLowerCase().includes(query);
            return matchesLang && matchesQuery;
        }).slice(0, SITE_CONFIG.maxVisibleRepos);

        if (filtered.length === 0) {
            reposGrid.innerHTML = `
                <div class="col-span-full p-8 rounded-2xl bg-white dark:bg-[#0d1322]/80 border border-slate-200 dark:border-white/[0.08] text-center">
                    <p class="text-sm font-semibold text-slate-500 dark:text-slate-400">${escapeHtml(t('repos.empty'))}</p>
                </div>
            `;
            return;
        }

        reposGrid.innerHTML = filtered.map(repo => {
            const langColor = langColors[repo.language] || '#6366f1';
            const desc = repo.description ? escapeHtml(repo.description) : escapeHtml(t('repos.noDesc'));
            const homepageUrl = repo.homepage && repo.homepage.trim() ? repo.homepage.trim() : '';

            return `
                <article class="spotlight-card flex flex-col p-6 rounded-2xl bg-white dark:bg-[#0d1322]/80 border border-slate-200 dark:border-white/[0.08] hover:-translate-y-1 transition-all duration-300">
                    <div class="flex items-start justify-between gap-3 mb-3">
                        <div class="flex items-center gap-2.5 min-w-0">
                            <i class="fa-solid fa-book-bookmark text-indigo-500 dark:text-cyan-400 shrink-0"></i>
                            <h3 class="text-base font-extrabold text-slate-900 dark:text-white truncate font-mono" dir="ltr">${escapeHtml(repo.name)}</h3>
                        </div>
                        <div class="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400 shrink-0 font-mono">
                            <span title="Stars"><i class="fa-regular fa-star text-amber-400 me-1"></i>${repo.stargazers_count || 0}</span>
                            <span title="Forks"><i class="fa-solid fa-code-fork text-indigo-400 me-1"></i>${repo.forks_count || 0}</span>
                        </div>
                    </div>

                    <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-5 flex-1 line-clamp-3">
                        ${desc}
                    </p>

                    <div class="flex items-center justify-between gap-2 pt-4 border-t border-slate-100 dark:border-white/[0.06]">
                        <div class="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                            ${repo.language ? `<span class="w-2.5 h-2.5 rounded-full" style="background-color: ${langColor};"></span><span>${escapeHtml(repo.language)}</span>` : ''}
                        </div>
                        <div class="flex items-center gap-2">
                            ${homepageUrl ? `
                                <a href="${escapeHtml(homepageUrl)}" target="_blank" rel="noopener noreferrer"
                                   class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors">
                                    <i class="fa-solid fa-arrow-up-right-from-square text-[10px]"></i>
                                    <span>${escapeHtml(t('repos.liveSite'))}</span>
                                </a>
                            ` : ''}
                            <a href="${escapeHtml(repo.html_url)}" target="_blank" rel="noopener noreferrer"
                               class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/[0.12] transition-colors">
                                <i class="fa-brands fa-github"></i>
                                <span>${escapeHtml(t('repos.viewRepo'))}</span>
                            </a>
                        </div>
                    </div>
                </article>
            `;
        }).join('');

        attachSpotlight(reposGrid);
    }

    if (repoSearchInput) {
        repoSearchInput.addEventListener('input', (e) => {
            state.searchQuery = e.target.value;
            renderRepos();
        });
    }

    /* =====================================================================
       11. الإشعارات العائمة (Toast) ونسخ البريد ونموذج التواصل
       ===================================================================== */
    const toastEl = document.getElementById('toast');
    const toastMsgEl = document.getElementById('toast-message');
    let toastTimer = null;

    function showToast(message) {
        if (!toastEl || !toastMsgEl) return;
        toastMsgEl.textContent = message;
        toastEl.classList.remove('opacity-0', 'translate-y-4');
        toastEl.classList.add('opacity-100', 'translate-y-0');

        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastEl.classList.add('opacity-0', 'translate-y-4');
            toastEl.classList.remove('opacity-100', 'translate-y-0');
        }, 3200);
    }

    const copyEmailBtn = document.getElementById('copy-email-btn');
    if (copyEmailBtn) {
        copyEmailBtn.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(SITE_CONFIG.email);
                showToast(t('contact.copied'));
            } catch (_) {
                const tempInput = document.createElement('input');
                tempInput.value = SITE_CONFIG.email;
                document.body.appendChild(tempInput);
                tempInput.select();
                document.execCommand('copy');
                document.body.removeChild(tempInput);
                showToast(t('contact.copied'));
            }
        });
    }

    const contactForm = document.getElementById('contact-form');
    const formError = document.getElementById('form-error');

    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const nameVal = (document.getElementById('name')?.value || '').trim();
            const emailVal = (document.getElementById('email')?.value || '').trim();
            const msgVal = (document.getElementById('message')?.value || '').trim();
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (!nameVal || !emailVal || !msgVal) {
                if (formError) {
                    formError.textContent = t('contact.errRequired');
                    formError.classList.remove('hidden');
                }
                return;
            }

            if (!emailPattern.test(emailVal)) {
                if (formError) {
                    formError.textContent = t('contact.errEmail');
                    formError.classList.remove('hidden');
                }
                return;
            }

            if (formError) formError.classList.add('hidden');
            contactForm.reset();
            showToast(t('contact.sentSuccess'));
        });
    }

    /* =====================================================================
       12. ربط الموقع بلوحة التحكم (Sveltia CMS - data/content.json)
       ===================================================================== */
    const projectsGrid = document.getElementById('projects-grid');

    function renderCMSProjects() {
        if (!projectsGrid || !Array.isArray(state.cmsProjects) || state.cmsProjects.length === 0) return;

        const gradients = [
            'from-indigo-600/90 to-blue-700/90',
            'from-blue-600/90 to-cyan-600/90',
            'from-slate-800 to-indigo-900'
        ];

        projectsGrid.innerHTML = state.cmsProjects.map((proj, index) => {
            const isAr = state.lang === 'ar';
            const title = isAr ? (proj.title_ar || proj.title_en || '') : (proj.title_en || proj.title_ar || '');
            const desc = isAr ? (proj.desc_ar || proj.desc_en || '') : (proj.desc_en || proj.desc_ar || '');
            const badge = proj.badge || 'Project';
            const icon = proj.icon || 'fa-solid fa-code';
            const grad = gradients[index % gradients.length];
            const tagsList = (proj.tags || '').split(',').map(tag => tag.trim()).filter(Boolean);
            const liveUrl = (proj.live_url || '').trim();
            const githubUrl = (proj.github_url || '').trim();

            return `
                <article class="spotlight-card group flex flex-col rounded-2xl bg-white dark:bg-[#0d1322]/80 border border-slate-200 dark:border-white/[0.08] hover:-translate-y-1.5 transition-all duration-300">
                    <div class="h-40 bg-gradient-to-br ${grad} p-6 flex items-center justify-center relative overflow-hidden">
                        <i class="${escapeHtml(icon)} text-5xl text-white/90 group-hover:scale-110 transition-transform duration-300"></i>
                        <span class="absolute top-3.5 end-3.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-black/30 text-white backdrop-blur-md">${escapeHtml(badge)}</span>
                    </div>
                    <div class="p-6 flex-1 flex flex-col">
                        <h3 class="text-lg font-extrabold text-slate-900 dark:text-white mb-2">${escapeHtml(title)}</h3>
                        <p class="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-5 flex-1">${escapeHtml(desc)}</p>
                        <div class="flex flex-wrap gap-1.5 mb-5">
                            ${tagsList.map(tag => `
                                <span class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">${escapeHtml(tag)}</span>
                            `).join('')}
                        </div>
                        <div class="flex items-center gap-2.5 pt-4 border-t border-slate-100 dark:border-white/[0.06]">
                            ${liveUrl ? `
                                <a href="${escapeHtml(liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn-sheen flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors">
                                    <i class="fa-solid fa-arrow-up-right-from-square"></i>
                                    <span>${escapeHtml(t('projects.liveDemo'))}</span>
                                </a>
                            ` : ''}
                            ${githubUrl ? `
                                <a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer" class="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/[0.12] transition-colors">
                                    <i class="fa-brands fa-github"></i>
                                    <span>${escapeHtml(t('projects.viewCode'))}</span>
                                </a>
                            ` : ''}
                        </div>
                    </div>
                </article>
            `;
        }).join('');

        attachSpotlight(projectsGrid);
    }

    async function loadCMSContent() {
        try {
            const response = await fetch('./data/content.json', { cache: 'no-store' });
            if (!response.ok) return;
            const data = await response.json();

            if (data.bio_ar) {
                TRANSLATIONS.ar['hero.bio'] = data.bio_ar;
                TRANSLATIONS.ar['about.overviewText'] = data.bio_ar;
            }
            if (data.bio_en) {
                TRANSLATIONS.en['hero.bio'] = data.bio_en;
                TRANSLATIONS.en['about.overviewText'] = data.bio_en;
            }

            if (data.email) {
                SITE_CONFIG.email = data.email;
                document.querySelectorAll('a[href^="mailto:"]').forEach(link => {
                    link.href = `mailto:${data.email}`;
                });
                const emailTextEl = document.getElementById('contact-email-link');
                if (emailTextEl) emailTextEl.textContent = data.email;
            }

            if (data.whatsapp) {
                const cleanWa = String(data.whatsapp).replace(/\D/g, '');
                document.querySelectorAll('a[href^="https://wa.me/"]').forEach(link => {
                    link.href = `https://wa.me/${cleanWa}`;
                });
                const waTextEl = document.getElementById('contact-whatsapp-link');
                if (waTextEl) waTextEl.textContent = `+${cleanWa}`;
            }

            if (Array.isArray(data.projects) && data.projects.length > 0) {
                state.cmsProjects = data.projects;
                renderCMSProjects();
            }

            applyLanguage(state.lang, false);
        } catch (_) {
            // يستمر الموقع بالمحتوى الافتراضي عند تعذر القراءة
        }
    }

    /* =====================================================================
       13. تشغيل وتهيئة جميع وظائف الموقع عند التحميل
       ===================================================================== */
    applyTheme(state.theme);
    applyLanguage(state.lang, false);
    initVSCodeWindow();
    attachSpotlight(document);
    initScrollReveal();
    handleScroll();
    fetchGitHubRepos();
    loadCMSContent();
});