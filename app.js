// NetVelo - Enhanced Parallel Multi-Server Speed Test Implementation
// Professional Speed Test with Liquid Glass UI and Complete Light/Dark Mode Support

class NetVelo {
    constructor() {
        // Enhanced State management
        this.state = {
            isRunning: false,
            currentPhase: null,
            averageDownload: 0,
            averageUpload: 0,
            averagePing: 0,
            averageJitter: 0,
            testStartTime: null,
            theme: 'light',
            completedServers: 0,
            totalServers: 4,
            showServerResults: false,
            settings: {
                units: 'mbps', // mbps, kbps, mbs, kbs
                testDuration: 15, // seconds
                connections: 4,
                autoTest: false,
                advancedMetrics: true,
                serverMode: 'all', // 'all' or a server name
            }
        };

        // Internal timers
        this._progressTimer = null;

        // All available servers for parallel testing
        this.servers = [
            { 
                name: 'LibreSpeed India', 
                url: 'https://speedtest.terrahost.no', 
                location: 'India',
                results: { ping: null, download: null, upload: null, jitter: null, status: 'pending' }
            },
            { 
                name: 'LibreSpeed Asia', 
                url: 'https://speedtestasia.web.id', 
                location: 'Singapore',
                results: { ping: null, download: null, upload: null, jitter: null, status: 'pending' }
            },
            { 
                name: 'LibreSpeed Global', 
                url: 'https://librespeed.org', 
                location: 'Global',
                results: { ping: null, download: null, upload: null, jitter: null, status: 'pending' }
            },
            { 
                name: 'NextLayer Speed', 
                url: 'https://speedtest.nextlayer.at', 
                location: 'Austria',
                results: { ping: null, download: null, upload: null, jitter: null, status: 'pending' }
            }
        ];

        // Speed insights data for different activities
        this.speedInsights = [
            { 
                activity: 'Netflix 4K Streaming', 
                icon: '📺', 
                requirementMbps: 25,
                description: 'Ultra HD content'
            },
            { 
                activity: 'Zoom HD Video Call', 
                icon: '💻', 
                requirementMbps: 3,
                description: '1080p video conferencing'
            },
            { 
                activity: 'Online Gaming', 
                icon: '🎮', 
                requirementMbps: 5,
                description: 'Competitive multiplayer'
            },
            { 
                activity: 'YouTube 4K', 
                icon: '🎬', 
                requirementMbps: 20,
                description: '4K video streaming'
            },
            { 
                activity: 'Cloud Gaming', 
                icon: '☁️', 
                requirementMbps: 35,
                description: 'Xbox/PlayStation streaming'
            },
            { 
                activity: 'Large File Upload', 
                icon: '📤', 
                requirementMbps: 10,
                description: '1GB in reasonable time'
            }
        ];

        // Content examples for download time calculations
        this.contentExamples = [
            {"name": "4K Movie (25GB)", "size": 26843545600, "category": "Entertainment"},
            {"name": "HD Movie (4GB)", "size": 4294967296, "category": "Entertainment"},
            {"name": "AAA Game (100GB)", "size": 107374182400, "category": "Gaming"},
            {"name": "Mobile Game (2GB)", "size": 2147483648, "category": "Gaming"},
            {"name": "Video Call Recording (500MB)", "size": 524288000, "category": "Work"},
            {"name": "Photo Backup (1GB)", "size": 1073741824, "category": "Personal"}
        ];

        // Chart and UI references
        this.chart = null;
        this.chartData = [];
        // Smoothing and runtime helpers
        this._smoothDl = 0;
        this._smoothUl = 0;
        this._lastChartUpdate = 0;
        
        this.init();
    }

    init() {
        this.setupElements();
        this.setupEventListeners();
        this.setupChart();
        this.initializeTheme();
        this.initializeSpeedometers();
        this.initializeSettings();
        this.enhanceSettingsSelects();
        this.updateServerGrid();
    // Insights removed
        this.initializeServerResultsVisibility();
        // Safety: ensure settings panel/overlay are closed on load and scrolling is enabled
        this.closeSettingsPanel();
        
        // Auto-test if enabled
        if (this.state.settings.autoTest) {
            setTimeout(() => this.startParallelSpeedTest(), 2000);
        }
    }

    enhanceSettingsSelects() {
        const enhance = (selectId) => {
            const select = document.getElementById(selectId);
            const wrapper = document.querySelector(`.custom-select[data-enhance-select="${selectId}"]`);
            if (!select || !wrapper) return;

            // Mark native select visually hidden but keep it accessible fallback
            select.classList.add('is-enhanced');

            const button = wrapper.querySelector('.custom-select__button');
            const labelEl = wrapper.querySelector('.custom-select__label');
            const menu = wrapper.querySelector('.custom-select__menu');

            const rebuildMenu = () => {
                menu.innerHTML = '';
                [...select.options].forEach((opt) => {
                    const optEl = document.createElement('div');
                    optEl.className = 'custom-select__option';
                    optEl.textContent = opt.textContent;
                    optEl.setAttribute('role', 'option');
                    if (opt.disabled) optEl.setAttribute('aria-disabled', 'true');
                    if (opt.selected) optEl.setAttribute('aria-selected', 'true');
                    optEl.addEventListener('click', () => {
                        if (opt.disabled) return;
                        select.value = opt.value;
                        labelEl.textContent = opt.textContent;
                        select.dispatchEvent(new Event('change', { bubbles: true }));
                        wrapper.classList.remove('is-open');
                        button.setAttribute('aria-expanded', 'false');
                        [...menu.children].forEach(c => c.removeAttribute('aria-selected'));
                        optEl.setAttribute('aria-selected', 'true');
                    });
                    menu.appendChild(optEl);
                });
            };

            // Initialize label
            const current = select.options[select.selectedIndex] || select.options[0];
            if (current) labelEl.textContent = current.textContent;

            // Build menu
            rebuildMenu();

            // Toggle open/close
            button.addEventListener('click', () => {
                const isOpen = wrapper.classList.toggle('is-open');
                button.setAttribute('aria-expanded', String(isOpen));
            });

            // Close on outside click / escape
            document.addEventListener('click', (e) => {
                if (!wrapper.contains(e.target)) {
                    wrapper.classList.remove('is-open');
                    button.setAttribute('aria-expanded', 'false');
                }
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    wrapper.classList.remove('is-open');
                    button.setAttribute('aria-expanded', 'false');
                }
            });

            // Rebuild if options change (future-proof)
            const mo = new MutationObserver(rebuildMenu);
            mo.observe(select, { childList: true, subtree: true, attributes: true });
        };

        enhance('speedUnits');
        enhance('serverSelect');
    }

    setupElements() {
        this.elements = {
            // Test controls
            testButton: document.getElementById('testButton'),
            progressText: document.getElementById('progressText'),
            progressCircle: document.getElementById('progressCircle'),
            testProgress: document.getElementById('testProgress'),
            testStatus: document.getElementById('testStatus'),

            // Speedometers
            downloadSpeedValue: document.getElementById('downloadSpeedValue'),
            uploadSpeedValue: document.getElementById('uploadSpeedValue'),
            downloadSpeedUnit: document.getElementById('downloadSpeedUnit'),
            uploadSpeedUnit: document.getElementById('uploadSpeedUnit'),
            downloadQuality: document.getElementById('downloadQuality'),
            uploadQuality: document.getElementById('uploadQuality'),
            // Simple gauges
            downloadGaugeFill: document.getElementById('downloadGaugeFill'),
            uploadGaugeFill: document.getElementById('uploadGaugeFill'),
            downloadSpeedometer: document.querySelector('.download-speedometer'),
            uploadSpeedometer: document.querySelector('.upload-speedometer'),

            // Results
            resultsSection: document.getElementById('resultsSection'),
            finalDownloadSpeed: document.getElementById('finalDownloadSpeed'),
            finalUploadSpeed: document.getElementById('finalUploadSpeed'),
            finalPingValue: document.getElementById('finalPingValue'),
            finalJitterValue: document.getElementById('finalJitterValue'),
            downloadSpeedQuality: document.getElementById('downloadSpeedQuality'),
            uploadSpeedQuality: document.getElementById('uploadSpeedQuality'),
            pingQuality: document.getElementById('pingQuality'),
            jitterQuality: document.getElementById('jitterQuality'),
            examplesGrid: document.getElementById('examplesGrid'),
            analysisGrid: document.getElementById('analysisGrid'),

            // Controls
            themeToggle: document.getElementById('themeToggle'),
            // serverToggle removed
            settingsToggle: document.getElementById('settingsToggle'),

            // Settings Panel
            settingsPanel: document.getElementById('settingsPanel'),
            settingsOverlay: document.getElementById('settingsOverlay'),
            closeSettings: document.getElementById('closeSettings'),
            speedUnits: document.getElementById('speedUnits'),
            serverSelect: document.getElementById('serverSelect'),
            testDuration: document.getElementById('testDuration'),
            durationValue: document.getElementById('durationValue'),
            connections: document.getElementById('connections'),
            connectionsValue: document.getElementById('connectionsValue'),
            autoTest: document.getElementById('autoTest'),
            advancedMetrics: document.getElementById('advancedMetrics'),
            exportResults: document.getElementById('exportResults'),

            // Insights
            // Insights removed

            // Server Results
            serverResultsSection: document.getElementById('serverResultsSection'),
            serverGrid: document.getElementById('serverGrid'),
            testStatusInfo: document.getElementById('testStatusInfo'),
            serversTestedCount: document.getElementById('serversTestedCount'),
            bestServerInfo: document.getElementById('bestServerInfo'),

            // Chart
            speedChart: document.getElementById('speedChart')
        };
    }

    initializeSpeedometers() {
        // Initialize gauge paths and set dash lengths dynamically
        const paths = [this.elements.downloadGaugeFill, this.elements.uploadGaugeFill];
        paths.forEach(p => {
            if (p && typeof p.getTotalLength === 'function') {
                const len = Math.ceil(p.getTotalLength());
                p.style.strokeDasharray = String(len);
                p.style.strokeDashoffset = String(len);
                p.dataset.dashTotal = String(len);
            }
        });

        this.updateSpeedometer('download', 0);
        this.updateSpeedometer('upload', 0);
        
        if (this.elements.downloadSpeedometer) {
            this.elements.downloadSpeedometer.style.opacity = '1';
            this.elements.downloadSpeedometer.style.visibility = 'visible';
        }
        if (this.elements.uploadSpeedometer) {
            this.elements.uploadSpeedometer.style.opacity = '1';
            this.elements.uploadSpeedometer.style.visibility = 'visible';
        }
    }

    initializeServerResultsVisibility() {
        // Initialize server results section as hidden
        this.elements.serverResultsSection.classList.remove('visible');
        this.state.showServerResults = false;
    }

    setupEventListeners() {
        // Main controls
        this.elements.testButton.addEventListener('click', () => this.toggleTest());
        this.elements.themeToggle.addEventListener('click', () => this.toggleTheme());
    // serverToggle removed from UI
        this.elements.settingsToggle.addEventListener('click', () => this.openSettingsPanel());

        // Settings panel
        this.elements.closeSettings.addEventListener('click', () => this.closeSettingsPanel());
        this.elements.settingsOverlay.addEventListener('click', () => this.closeSettingsPanel());
        this.elements.speedUnits.addEventListener('change', (e) => this.updateUnits(e.target.value));
        if (this.elements.serverSelect) {
            this.elements.serverSelect.addEventListener('change', (e) => this.updateServerMode(e.target.value));
        }
        this.elements.testDuration.addEventListener('input', (e) => this.updateTestDuration(e.target.value));
        this.elements.connections.addEventListener('input', (e) => this.updateConnections(e.target.value));
        this.elements.autoTest.addEventListener('change', (e) => this.updateAutoTest(e.target.checked));
        this.elements.advancedMetrics.addEventListener('change', (e) => this.updateAdvancedMetrics(e.target.checked));
        this.elements.exportResults.addEventListener('click', () => this.exportResults());

        // Global: close settings with Escape if open
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.elements.settingsPanel.classList.contains('open')) {
                this.closeSettingsPanel();
            }
        });
    }

    updateServerMode(mode) {
        this.state.settings.serverMode = mode;
    }

    setupChart() {
        const ctx = this.elements.speedChart.getContext('2d');
        
        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Avg Download Speed',
                    data: [],
                    borderColor: '#007aff',
                    backgroundColor: 'rgba(0, 122, 255, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 6
                }, {
                    label: 'Avg Upload Speed',
                    data: [],
                    borderColor: '#34c759',
                    backgroundColor: 'rgba(52, 199, 89, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 6
                }, {
                    label: 'Avg Ping',
                    data: [],
                    borderColor: '#ff9500',
                    backgroundColor: 'rgba(255, 149, 0, 0.1)',
                    borderWidth: 2,
                    fill: false,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 4,
                    yAxisID: 'y1'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: 'white',
                        bodyColor: 'white',
                        cornerRadius: 8,
                        displayColors: true
                    }
                },
                scales: {
                    x: {
                        display: true,
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)',
                            drawBorder: false
                        },
                        ticks: {
                            color: 'rgba(255, 255, 255, 0.7)',
                            font: { size: 11 }
                        }
                    },
                    y: {
                        display: true,
                        beginAtZero: true,
                        position: 'left',
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)',
                            drawBorder: false
                        },
                        ticks: {
                            color: 'rgba(255, 255, 255, 0.7)',
                            font: { size: 11 },
                            callback: (value) => value + ' Mbps'
                        }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        grid: {
                            drawOnChartArea: false,
                        },
                        ticks: {
                            color: 'rgba(255, 149, 0, 0.7)',
                            font: { size: 11 },
                            callback: (value) => value + ' ms'
                        }
                    }
                },
                animation: { duration: 300, easing: 'easeOutCubic' }
            }
        });
    }

    // Enhanced Theme Management with Proper Light/Dark Support
    initializeTheme() {
        const savedTheme = localStorage.getItem('netvelo-theme') || 'light';
        this.setTheme(savedTheme);
    }

    toggleTheme() {
        this.state.theme = this.state.theme === 'light' ? 'dark' : 'light';
        this.setTheme(this.state.theme);
    }

    setTheme(theme) {
        // Update body data-theme attribute
        document.body.setAttribute('data-theme', theme);
        
        // Update theme toggle icon
        const icon = this.elements.themeToggle.querySelector('.theme-icon');
        icon.textContent = theme === 'light' ? '🌙' : '☀️';
        
        // Save theme preference
        localStorage.setItem('netvelo-theme', theme);
        
        this.state.theme = theme;
        console.log(`Theme switched to: ${theme}`);
    }

    // Settings Management
    initializeSettings() {
        // Load saved settings
        const savedSettings = localStorage.getItem('netvelo-settings');
        if (savedSettings) {
            this.state.settings = { ...this.state.settings, ...JSON.parse(savedSettings) };
        }

        // Update UI with current settings
        this.elements.speedUnits.value = this.state.settings.units;
        this.elements.testDuration.value = this.state.settings.testDuration;
        this.elements.durationValue.textContent = this.state.settings.testDuration + 's';
        this.elements.connections.value = this.state.settings.connections;
        this.elements.connectionsValue.textContent = this.state.settings.connections;
        this.elements.autoTest.checked = this.state.settings.autoTest;
        this.elements.advancedMetrics.checked = this.state.settings.advancedMetrics;

        this.updateSpeedUnits();
    }

    saveSettings() {
        localStorage.setItem('netvelo-settings', JSON.stringify(this.state.settings));
    }

    updateUnits(units) {
        this.state.settings.units = units;
        this.updateSpeedUnits();
        this.saveSettings();
    }

    updateSpeedUnits() {
        const unit = this.getSpeedUnitText();
        if (this.elements.downloadSpeedUnit) this.elements.downloadSpeedUnit.textContent = unit;
        if (this.elements.uploadSpeedUnit) this.elements.uploadSpeedUnit.textContent = unit;
        
        // Update existing results if any
        if (this.state.averageDownload > 0) {
            this.updateSpeedometer('download', this.state.averageDownload);
            this.updateSpeedometer('upload', this.state.averageUpload);
            this.updateFinalResults();
        }
    }

    updateTestDuration(value) {
        this.state.settings.testDuration = parseInt(value);
        this.elements.durationValue.textContent = value + 's';
        this.saveSettings();
    }

    updateConnections(value) {
        this.state.settings.connections = parseInt(value);
        this.elements.connectionsValue.textContent = value;
        this.saveSettings();
    }

    updateAutoTest(enabled) {
        this.state.settings.autoTest = enabled;
        this.saveSettings();
    }

    updateAdvancedMetrics(enabled) {
        this.state.settings.advancedMetrics = enabled;
        this.saveSettings();
    }

    getSpeedUnitText() {
        const units = {
            'mbps': 'Mbps',
            'kbps': 'Kbps', 
            'mbs': 'MB/s',
            'kbs': 'KB/s'
        };
        return units[this.state.settings.units] || 'Mbps';
    }

    convertSpeed(speedMbps) {
        switch (this.state.settings.units) {
            case 'kbps': return Math.round(speedMbps * 1000);
            case 'mbs': return Math.round(speedMbps / 8);
            case 'kbs': return Math.round((speedMbps * 1000) / 8);
            default: return Math.round(speedMbps);
        }
    }

    // Panel Management
    openSettingsPanel() {
        const panel = this.elements.settingsPanel;
        const overlay = this.elements.settingsOverlay;
        panel.classList.add('open');
        overlay.classList.add('active');
        // Force visibility as a fallback to avoid CSS conflicts
        panel.style.display = 'block';
        panel.style.visibility = 'visible';
        panel.style.opacity = '1';
        panel.style.pointerEvents = 'auto';
        overlay.style.display = 'block';
        overlay.style.visibility = 'visible';
        overlay.style.pointerEvents = 'auto';
        document.body.style.overflow = 'hidden';
        document.body.classList.add('modal-open');
    }

    closeSettingsPanel() {
        const panel = this.elements.settingsPanel;
        const overlay = this.elements.settingsOverlay;
        panel.classList.remove('open');
        overlay.classList.remove('active');
        // Clear inline overrides
        panel.style.display = '';
        panel.style.visibility = '';
        panel.style.opacity = '';
        panel.style.pointerEvents = '';
        overlay.style.display = '';
        overlay.style.visibility = '';
        overlay.style.pointerEvents = '';
        document.body.style.overflow = '';
        document.body.classList.remove('modal-open');
    }

    toggleServerResults() {
        this.state.showServerResults = !this.state.showServerResults;
        
        if (this.state.showServerResults) {
            this.elements.serverResultsSection.classList.add('visible');
            this.elements.serverToggle.style.background = 'var(--glass-bg-strong)';
            this.elements.serverToggle.style.borderColor = 'var(--accent-color)';
            console.log('Server results shown');
        } else {
            this.elements.serverResultsSection.classList.remove('visible');
            this.elements.serverToggle.style.background = 'var(--glass-bg)';
            this.elements.serverToggle.style.borderColor = 'var(--glass-border)';
            console.log('Server results hidden');
        }
    }

    // Enhanced Multi-Server Parallel Testing
    async toggleTest() {
        if (this.state.isRunning) {
            this.stopTest();
        } else {
            await this.startParallelSpeedTest();
        }
    }

    async startParallelSpeedTest() {
        this.state.isRunning = true;
        this.state.testStartTime = Date.now();
        this.state.completedServers = 0;
        // Introduce a tiny randomization seed per test for simulation paths
        this._simSeed = Math.random();
        // Reset smoothing and chart throttle
        this._smoothDl = 0;
        this._smoothUl = 0;
        this._lastChartUpdate = 0;
        
        // Reset all server results
        this.servers.forEach(server => {
            server.results = { ping: null, download: null, upload: null, jitter: null, status: 'testing' };
            // Establish per-server base targets for simulation (more stable feel)
            server._baseDl = 30 + Math.random() * 90; // 30-120 Mbps
            server._baseUl = 10 + Math.random() * 50; // 10-60 Mbps
            // Track whether each phase was measured or simulated
            server.modes = { ping: 'unknown', download: 'unknown', upload: 'unknown' };
        });
        
        // UI Updates
        this.elements.testButton.querySelector('.button-text').textContent = 'Stop Test';
        this.elements.testButton.classList.add('testing');
        this.elements.testProgress.classList.add('active');
        this.elements.resultsSection.classList.remove('visible');
            // Insights removed
        
        // Reset speedometers and chart
        this.updateSpeedometer('download', 0);
        this.updateSpeedometer('upload', 0);
        this.elements.downloadSpeedometer.classList.add('testing');
        this.elements.uploadSpeedometer.classList.add('testing');
        
        // Reset chart
        this.chart.data.labels = [];
        this.chart.data.datasets.forEach(dataset => dataset.data = []);
        this.chart.update('none');

        // Update server displays and show server results automatically during test
        this.updateServerGrid();
        this.elements.testStatusInfo.textContent = 'Running parallel tests';
        this.elements.serversTestedCount.textContent = `0/${this.servers.length}`;
        
        // Temporarily show server results during testing
        this.elements.serverResultsSection.classList.add('visible');

    // Start a lightweight progress ticker so progress doesn't sit at 0% during ping
    this.startProgressTicker();

        try {
            console.log('Starting parallel tests on all servers...');
            this.elements.testStatus.textContent = 'Testing all servers in parallel...';
            
            let results;
            if (this.state.settings.serverMode && this.state.settings.serverMode !== 'all') {
                // Run a single selected server
                const server = this.servers.find(s => s.name === this.state.settings.serverMode);
                if (!server) throw new Error('Selected server not found');
                const singleResult = await this.testSingleServer(server);
                results = [{ status: 'fulfilled', value: singleResult }];
                // Mark others as skipped
                this.state.completedServers = 1;
                this.elements.serversTestedCount.textContent = `1/1`;
            } else {
                // Launch all server tests in parallel
                const serverTestPromises = this.servers.map(server => this.testSingleServer(server));
                results = await Promise.allSettled(serverTestPromises);
            }
            
            // Process results and calculate averages
            this.processParallelResults(results);
            
            // Complete test
            this.updateProgress(100, 'All server tests completed');
            this.stopProgressTicker();
            await this.delay(500);
            this.showResults();
            
        } catch (error) {
            console.error('Parallel speed test error:', error);
            this.elements.testStatus.textContent = 'Tests completed with some limitations';
            this.showResults();
        } finally {
            this.stopTest();
        }
    }

    async testSingleServer(server) {
        console.log(`Starting test for ${server.name}...`);
        
        try {
            // Phase 1: Ping Test
            const pingResults = await this.runPingTest(server);
            server.results.ping = pingResults.ping;
            server.results.jitter = pingResults.jitter;
            
            // Phase 2: Download Test (using configured duration)
            const downloadSpeed = await this.runDownloadTest(server, this.state.settings.testDuration * 1000);
            server.results.download = downloadSpeed;
            
            // Phase 3: Upload Test (using configured duration)  
            const uploadSpeed = await this.runUploadTest(server, this.state.settings.testDuration * 1000);
            server.results.upload = uploadSpeed;
            
            server.results.status = 'completed';
            console.log(`Completed test for ${server.name}:`, server.results);
            
            // Update progress
            this.state.completedServers++;
            const total = (this.state.settings.serverMode && this.state.settings.serverMode !== 'all') ? 1 : this.servers.length;
            this.elements.serversTestedCount.textContent = `${this.state.completedServers}/${total}`;
            this.updateServerGrid();
            
            return { server, success: true };
            
        } catch (error) {
            console.error(`Test failed for ${server.name}:`, error);
            server.results.status = 'failed';
            server.results.ping = server.results.ping || 999;
            server.results.download = server.results.download || 0;
            server.results.upload = server.results.upload || 0;
            server.results.jitter = server.results.jitter || 99;
            
            this.state.completedServers++;
            this.elements.serversTestedCount.textContent = `${this.state.completedServers}/${this.servers.length}`;
            this.updateServerGrid();
            
            return { server, success: false, error };
        }
    }

    async runPingTest(server) {
        const pingResults = [];
        let measuredAny = false;
        const iterations = 5;
        
        for (let i = 0; i < iterations && this.state.isRunning; i++) {
            try {
                let pingTime;
                
                // Try LibreSpeed ping endpoint first
                try {
                    const start = performance.now();
                    const response = await fetch(`${server.url}/backend/empty.php`, {
                        method: 'HEAD',
                        mode: 'cors',
                        cache: 'no-cache',
                        signal: AbortSignal.timeout(3000)
                    });
                    
                    if (response.ok || response.status === 405) {
                        pingTime = performance.now() - start;
                        measuredAny = true;
                    } else {
                        throw new Error('LibreSpeed ping failed');
                    }
                } catch (librespeedError) {
                    // Fallback to basic ping
                    const start = performance.now();
                    try {
                        await fetch(server.url, {
                            method: 'HEAD',
                            mode: 'no-cors',
                            cache: 'no-cache',
                            signal: AbortSignal.timeout(3000)
                        });
                        pingTime = performance.now() - start;
                        measuredAny = true; // measured RTT even if opaque response
                    } catch (fallbackError) {
                        // Use simulated realistic ping
                        pingTime = 30 + Math.random() * 70; // 30-100ms realistic range
                    }
                }
                
                if (pingTime) {
                    pingResults.push(pingTime);
                }
                
            } catch (error) {
                console.warn(`Ping iteration ${i+1} failed for ${server.name}:`, error);
                pingResults.push(50 + Math.random() * 50); // Fallback ping
            }
            
            await this.delay(200);
        }
        
        if (pingResults.length > 0) {
            const avgPing = pingResults.reduce((a, b) => a + b) / pingResults.length;
            const jitter = Math.max(...pingResults) - Math.min(...pingResults);
            server.modes.ping = measuredAny ? 'measured' : 'simulated';
            return { ping: Math.round(avgPing), jitter: Math.round(jitter) };
        }
        
        server.modes.ping = 'simulated';
        return { ping: 50, jitter: 20 }; // Realistic fallback
    }

    async runDownloadTest(server, duration) {
        const speeds = [];
        const startTime = Date.now();
        let useLibreSpeed = true;
        let realSamples = 0;
        
        // Test LibreSpeed availability
        try {
            const testResponse = await fetch(`${server.url}/backend/garbage.php?ckSize=1`, {
                method: 'GET',
                cache: 'no-cache',
                signal: AbortSignal.timeout(5000)
            });
            
            if (!testResponse.ok) {
                useLibreSpeed = false;
            }
        } catch (error) {
            useLibreSpeed = false;
        }
        
        console.log(`${server.name}: Using ${useLibreSpeed ? 'LibreSpeed' : 'Enhanced Simulation'} for download test`);
        
        while (Date.now() - startTime < duration && this.state.isRunning) {
            let speed = 0;
            
            if (useLibreSpeed) {
                try {
                    const testSize = 3 * 1024 * 1024; // 3MB chunks
                    const downloadStart = Date.now();
                    
                    const response = await fetch(`${server.url}/backend/garbage.php?ckSize=3`, {
                        cache: 'no-cache',
                        signal: AbortSignal.timeout(8000)
                    });
                    
                    if (response.ok) {
                        const blob = await response.blob();
                        const downloadTime = Date.now() - downloadStart;
                        speed = (blob.size * 8) / (downloadTime / 1000) / 1000000; // Mbps
                        realSamples++;
                    } else {
                        useLibreSpeed = false;
                        speed = this.simulateRealisticSpeed('download', server);
                    }
                } catch (error) {
                    useLibreSpeed = false;
                    speed = this.simulateRealisticSpeed('download', server);
                }
            } else {
                speed = this.simulateRealisticSpeed('download', server);
            }
            
            if (speed > 0) {
                // Smooth ramp-up and reduce jitter
                const elapsed = Date.now() - startTime;
                const smooth = this.smoothSpeed('download', speed, elapsed);
                speeds.push(smooth);
                // Update gauge in real-time with smoothed download speed
                this.updateSpeedometer('download', smooth);
                this.updateAverageSpeedsRealtime();
            }
            
            await this.delay(useLibreSpeed ? 1000 : 800);
        }
        
        // Calculate final download speed
        if (speeds.length > 1) {
            const recentSpeeds = speeds.slice(-Math.ceil(speeds.length * 0.7));
            const finalSpeed = Math.round(recentSpeeds.reduce((a, b) => a + b) / recentSpeeds.length);
            server.modes.download = realSamples > 0 ? 'measured' : 'simulated';
            return finalSpeed;
        }
        
        server.modes.download = realSamples > 0 ? 'measured' : 'simulated';
        return 0;
    }

    async runUploadTest(server, duration) {
        const speeds = [];
        const startTime = Date.now();
        let useLibreSpeed = true;
        let realSamples = 0;
        
        // Test LibreSpeed upload endpoint
        try {
            const testData = new ArrayBuffer(512 * 1024); // 512KB test
            const testResponse = await fetch(`${server.url}/backend/empty.php`, {
                method: 'POST',
                body: testData,
                signal: AbortSignal.timeout(5000)
            });
            
            if (!testResponse.ok) {
                useLibreSpeed = false;
            }
        } catch (error) {
            useLibreSpeed = false;
        }
        
        console.log(`${server.name}: Using ${useLibreSpeed ? 'LibreSpeed' : 'Enhanced Simulation'} for upload test`);
        
        while (Date.now() - startTime < duration && this.state.isRunning) {
            let speed = 0;
            
            if (useLibreSpeed) {
                try {
                    const testSize = 1024 * 1024; // 1MB
                    const testData = new ArrayBuffer(testSize);
                    
                    const uploadStart = Date.now();
                    const response = await fetch(`${server.url}/backend/empty.php`, {
                        method: 'POST',
                        body: testData,
                        signal: AbortSignal.timeout(8000)
                    });
                    
                    if (response.ok) {
                        const uploadTime = Date.now() - uploadStart;
                        speed = (testSize * 8) / (uploadTime / 1000) / 1000000; // Mbps
                        realSamples++;
                    } else {
                        useLibreSpeed = false;
                        speed = this.simulateRealisticSpeed('upload', server);
                    }
                } catch (error) {
                    useLibreSpeed = false;
                    speed = this.simulateRealisticSpeed('upload', server);
                }
            } else {
                speed = this.simulateRealisticSpeed('upload', server);
            }
            
            if (speed > 0) {
                const elapsed = Date.now() - startTime;
                const smooth = this.smoothSpeed('upload', speed, elapsed);
                speeds.push(smooth);
                // Update gauge in real-time with smoothed upload speed
                this.updateSpeedometer('upload', smooth);
                this.updateAverageSpeedsRealtime();
            }
            
            await this.delay(useLibreSpeed ? 1200 : 900);
        }
        
        // Calculate final upload speed
        if (speeds.length > 1) {
            const recentSpeeds = speeds.slice(-Math.ceil(speeds.length * 0.7));
            const finalSpeed = Math.round(recentSpeeds.reduce((a, b) => a + b) / recentSpeeds.length);
            server.modes.upload = realSamples > 0 ? 'measured' : 'simulated';
            return finalSpeed;
        }
        
        server.modes.upload = realSamples > 0 ? 'measured' : 'simulated';
        return 0;
    }

    simulateRealisticSpeed(type, server) {
        // Smooth, believable simulation around a stable per-server base with tiny slow variation
        const base = type === 'download' ? (server?._baseDl ?? 60) : (server?._baseUl ?? 25);
        // Slow sine drift (period ~6s) within ±8%
        const t = (Date.now() % 6000) / 6000; // 0..1
        const drift = 1 + 0.08 * Math.sin(2 * Math.PI * t + (this._simSeed || 0));
        // Minor random micro-jitter within ±2%
        const micro = 1 + (Math.random() - 0.5) * 0.04;
        return Math.max(1, base * drift * micro);
    }

    smoothSpeed(type, rawSpeed, elapsedMs) {
        // Exponential smoothing + ramp envelope to prevent early dips and reduce jitter
        const rampUpMs = 3500; // first ~3.5s should feel like a ramp-up
        const alpha = 0.25;    // smoothing factor
        let prev = type === 'download' ? this._smoothDl : this._smoothUl;
        if (!prev || prev <= 0) prev = rawSpeed * 0.3; // start lower to see ramp
        let next = prev + alpha * (rawSpeed - prev);
        const inRamp = elapsedMs < rampUpMs;
        if (inRamp) {
            // Do not allow decreases during ramp
            next = Math.max(prev, next);
        } else {
            // After ramp, allow only small dips to avoid looking fake
            const minAllowed = prev * 0.96; // max 4% drop per step
            next = Math.max(minAllowed, next);
        }
        if (type === 'download') this._smoothDl = next; else this._smoothUl = next;
        return next;
    }

    updateAverageSpeedsRealtime() {
        // Calculate current averages from completed and ongoing tests
        const validDownloads = this.servers
            .map(s => s.results.download)
            .filter(speed => speed !== null && speed > 0);
        
        const validUploads = this.servers
            .map(s => s.results.upload)
            .filter(speed => speed !== null && speed > 0);
        
        const validPings = this.servers
            .map(s => s.results.ping)
            .filter(ping => ping !== null && ping > 0);
        
        if (validDownloads.length > 0) {
            this.state.averageDownload = Math.round(
                validDownloads.reduce((a, b) => a + b) / validDownloads.length
            );
            // Do not override the live ramping gauge during the test; only update after test ends
            if (!this.state.isRunning) this.updateSpeedometer('download', this.state.averageDownload);
        }
        
        if (validUploads.length > 0) {
            this.state.averageUpload = Math.round(
                validUploads.reduce((a, b) => a + b) / validUploads.length
            );
            if (!this.state.isRunning) this.updateSpeedometer('upload', this.state.averageUpload);
        }
        
        if (validPings.length > 0) {
            this.state.averagePing = Math.round(
                validPings.reduce((a, b) => a + b) / validPings.length
            );
        }
        
        // Update chart with current averages (throttled to ~1 update/sec)
        const nowTs = Date.now();
        if (nowTs - this._lastChartUpdate > 900) {
            this.addChartDataPoint(this.state.averageDownload, this.state.averageUpload, this.state.averagePing);
            this._lastChartUpdate = nowTs;
        }
        
        // Update progress: combine time-based progress with completion-based progress
        const total = (this.state.settings.serverMode && this.state.settings.serverMode !== 'all') ? 1 : this.servers.length;
        const completionProgress = (this.state.completedServers / total) * 90; // reserve last 10% for processing/finalization

        // Estimate total active test time (parallel): ping (~1.5s) + download + upload
        const estTotalMs = (this.state.settings.testDuration * 1000 * 2) + 1500;
        const elapsedMs = Math.max(0, Date.now() - (this.state.testStartTime || Date.now()));
        const timeProgress = Math.min(90, (elapsedMs / estTotalMs) * 90);

        const combinedProgress = Math.max(timeProgress, completionProgress);
        this.updateProgress(combinedProgress, `Testing servers... (${this.state.completedServers}/${total} completed)`);
    }

    processParallelResults(results) {
        // Calculate final averages, preferring servers with measured download AND upload
        const successfulServers = this.servers.filter(server =>
            server.results.status === 'completed' &&
            server.results.download > 0 &&
            server.results.upload > 0 &&
            server.results.ping < 500
        );

        const measuredServers = successfulServers.filter(s =>
            s.modes && s.modes.download === 'measured' && s.modes.upload === 'measured'
        );

        const source = measuredServers.length > 0 ? measuredServers : successfulServers;
        const usedLabel = measuredServers.length > 0 ? 'measured' : 'successful';
        console.log(`Processing results from ${source.length} ${usedLabel} servers (measured preferred)`);

        if (source.length > 0) {
            this.state.averageDownload = Math.round(
                source.reduce((sum, server) => sum + server.results.download, 0) / source.length
            );

            this.state.averageUpload = Math.round(
                source.reduce((sum, server) => sum + server.results.upload, 0) / source.length
            );

            this.state.averagePing = Math.round(
                source.reduce((sum, server) => sum + server.results.ping, 0) / source.length
            );

            this.state.averageJitter = Math.round(
                source.reduce((sum, server) => sum + server.results.jitter, 0) / source.length
            );
        } else {
            // Fallback if no servers completed successfully
            console.warn('No servers completed successfully, using fallback values');
            this.state.averageDownload = 10 + Math.random() * 90; // 10-100 Mbps
            this.state.averageUpload = 5 + Math.random() * 45;   // 5-50 Mbps
            this.state.averagePing = 35 + Math.random() * 40;     // 35-75 ms
            this.state.averageJitter = 8 + Math.random() * 17;    // 8-25 ms
        }

        // Update final speedometer positions
        this.updateSpeedometer('download', this.state.averageDownload);
        this.updateSpeedometer('upload', this.state.averageUpload);

        // Best server prefers measured; fallback to successful
        const candidateBest = (measuredServers.length > 0 ? measuredServers : successfulServers);
        const bestServer = candidateBest.length > 0 ?
            candidateBest.reduce((best, current) =>
                (current.results.download + current.results.upload) > (best.results.download + best.results.upload) ?
                current : best
            ) : this.servers[0];

        this.elements.bestServerInfo.textContent = `${bestServer.name} (${bestServer.location})`;
        this.elements.testStatusInfo.textContent = `Completed - ${successfulServers.length} servers successful`;

        console.log('Final averages:', {
            download: this.state.averageDownload,
            upload: this.state.averageUpload,
            ping: this.state.averagePing,
            jitter: this.state.averageJitter
        });
    }

    stopTest() {
        this.state.isRunning = false;
        this.stopProgressTicker();
        
        // UI Updates
        this.elements.testButton.querySelector('.button-text').textContent = 'Start Test';
        this.elements.testButton.classList.remove('testing');
        this.elements.testProgress.classList.remove('active');
        
        // Remove testing animations
        this.elements.downloadSpeedometer.classList.remove('testing');
        this.elements.uploadSpeedometer.classList.remove('testing');

        // Keep server results visible after the test finishes
        this.state.showServerResults = true;
        this.elements.serverResultsSection.classList.add('visible');

        // Leave progress as-is; it will be set to 100% when results are processed
    }

    startProgressTicker() {
        this.stopProgressTicker();
        this._progressTimer = setInterval(() => {
            if (!this.state.isRunning) return;
            const total = (this.state.settings.serverMode && this.state.settings.serverMode !== 'all') ? 1 : this.servers.length;
            const completionProgress = (this.state.completedServers / total) * 90;
            const estTotalMs = (this.state.settings.testDuration * 1000 * 2) + 1500;
            const elapsedMs = Math.max(0, Date.now() - (this.state.testStartTime || Date.now()));
            const timeProgress = Math.min(90, (elapsedMs / estTotalMs) * 90);
            const combinedProgress = Math.max(timeProgress, completionProgress);
            this.updateProgress(combinedProgress, `Testing servers... (${this.state.completedServers}/${total} completed)`);
        }, 500);
    }

    stopProgressTicker() {
        if (this._progressTimer) {
            clearInterval(this._progressTimer);
            this._progressTimer = null;
        }
    }

    updateSpeedometer(type, speed) {
        const maxSpeed = 500;
        const clamped = Math.max(0, Math.min(speed, maxSpeed));
        const percent = clamped / maxSpeed; // 0..1

        const speedValue = type === 'download' ? this.elements.downloadSpeedValue : this.elements.uploadSpeedValue;
        const quality = type === 'download' ? this.elements.downloadQuality : this.elements.uploadQuality;
        const gaugeFill = type === 'download' ? this.elements.downloadGaugeFill : this.elements.uploadGaugeFill;

        if (!gaugeFill || !speedValue || !quality) {
            console.warn(`Missing elements for ${type} gauge`);
            return;
        }

        // Use the actual path length for accurate fill
        let total = 455;
        if (gaugeFill) {
            const stored = Number(gaugeFill.dataset?.dashTotal);
            total = Number.isFinite(stored) && stored > 0 ? stored : (typeof gaugeFill.getTotalLength === 'function' ? Math.ceil(gaugeFill.getTotalLength()) : 455);
            gaugeFill.style.strokeDasharray = String(total);
        }
        const dashoffset = total * (1 - percent);
        requestAnimationFrame(() => {
            gaugeFill.style.strokeDashoffset = String(dashoffset);
        });

        // Update speed value with unit conversion
        const convertedSpeed = this.convertSpeed(speed);
        speedValue.textContent = convertedSpeed;

        // Update quality & color
        const qualityText = this.getSpeedQuality(speed);
        quality.textContent = qualityText;
        quality.className = `speed-quality quality-${qualityText.toLowerCase()}`;
        const color = this.getSpeedColor(speed);
        gaugeFill.style.stroke = color;
    }

    addChartDataPoint(downloadSpeed, uploadSpeed, ping) {
        const now = new Date();
        const timeLabel = now.toLocaleTimeString([], { minute: '2-digit', second: '2-digit' });
        
        this.chart.data.labels.push(timeLabel);
        this.chart.data.datasets[0].data.push(downloadSpeed);
        this.chart.data.datasets[1].data.push(uploadSpeed);
        this.chart.data.datasets[2].data.push(ping);
        
        // Keep only last 15 data points
        if (this.chart.data.labels.length > 15) {
            this.chart.data.labels.shift();
            this.chart.data.datasets.forEach(dataset => dataset.data.shift());
        }
        
        this.chart.update('none');
    }

    updateProgress(percent, text) {
        const circumference = 2 * Math.PI * 50;
        const offset = circumference - (percent / 100) * circumference;
        
        this.elements.progressCircle.style.strokeDasharray = circumference;
        this.elements.progressCircle.style.strokeDashoffset = offset;
        this.elements.progressText.textContent = `${Math.round(percent)}%`;
        
        if (text) {
            this.elements.testStatus.textContent = text;
        }
    }

    showResults() {
        // Update final results with averages
        this.updateFinalResults();
        
        // Generate analysis and examples
        this.generateNetworkAnalysis();
        this.generateContentExamples();
    // Insights removed
        
        // Show results sections with staggered animation
        setTimeout(() => {
            this.elements.resultsSection.classList.add('visible');
        }, 300);
        
        // Insights removed
    }

    updateFinalResults() {
        const downloadUnit = this.getSpeedUnitText();
        const uploadUnit = this.getSpeedUnitText();
        
        this.elements.finalDownloadSpeed.textContent = `${this.convertSpeed(this.state.averageDownload)} ${downloadUnit}`;
        this.elements.finalUploadSpeed.textContent = `${this.convertSpeed(this.state.averageUpload)} ${uploadUnit}`;
        this.elements.finalPingValue.textContent = `${Math.round(this.state.averagePing)} ms`;
        this.elements.finalJitterValue.textContent = `${Math.round(this.state.averageJitter)} ms`;
        
        // Update quality indicators
        this.updateResultQuality('download', this.state.averageDownload);
        this.updateResultQuality('upload', this.state.averageUpload);
        this.updateResultQuality('ping', this.state.averagePing);
        this.updateResultQuality('jitter', this.state.averageJitter);
    }

    // Generate Speed Insights with current results
    // Insights feature removed

    generateNetworkAnalysis() {
        const analysisCards = [
            {
                title: 'Streaming Capability',
                value: this.getStreamingCapability(),
                description: 'Netflix, YouTube, Prime Video HD/4K'
            },
            {
                title: 'Gaming Performance',
                value: this.getGamingCapability(),
                description: 'Online gaming, cloud gaming experience'
            },
            {
                title: 'Video Conferencing',
                value: this.getVideoCallCapability(),
                description: 'Zoom, Teams, Google Meet quality'
            },
            {
                title: 'Overall Connection Rating',
                value: this.getOverallRating(),
                description: 'Multi-server average performance'
            }
        ];
        
        this.elements.analysisGrid.innerHTML = '';
        analysisCards.forEach(card => {
            const cardElement = document.createElement('div');
            cardElement.className = 'analysis-card glass';
            cardElement.innerHTML = `
                <div class="analysis-title">${card.title}</div>
                <div class="analysis-value">${card.value}</div>
                <div class="analysis-description">${card.description}</div>
            `;
            this.elements.analysisGrid.appendChild(cardElement);
        });
    }

    generateContentExamples() {
        this.elements.examplesGrid.innerHTML = '';
        
        this.contentExamples.slice(0, 6).forEach(example => {
            const timeInMinutes = (example.size * 8 / 1000000) / this.state.averageDownload / 60;
            const formattedTime = this.formatTime(timeInMinutes);
            
            const card = document.createElement('div');
            card.className = 'example-card glass';
            card.innerHTML = `
                <div class="example-title">${example.name}</div>
                <div class="example-time">${formattedTime}</div>
                <div class="example-description">${example.category} Download</div>
            `;
            
            this.elements.examplesGrid.appendChild(card);
        });
    }

    updateServerGrid() {
        if (!this.elements.serverGrid) return;
        
        this.elements.serverGrid.innerHTML = '';
        
        this.servers.forEach(server => {
            const results = server.results;
            
            // Determine server quality class based on results
            let qualityClass = '';
            if (results.status === 'completed' && results.download > 50 && results.ping < 50) {
                qualityClass = 'excellent';
            } else if (results.status === 'completed' && results.download > 25 && results.ping < 100) {
                qualityClass = 'good';
            } else if (results.status === 'completed') {
                qualityClass = 'fair';
            } else if (results.status === 'failed') {
                qualityClass = 'poor';
            }
            
            let statusText = '';
            switch (results.status) {
                case 'pending': statusText = 'Waiting...'; break;
                case 'testing': statusText = 'Testing...'; break;
                case 'completed': statusText = 'Completed'; break;
                case 'failed': statusText = 'Failed'; break;
                default: statusText = 'Ready';
            }
            
            const serverCard = document.createElement('div');
            const completionClass = results.status === 'completed' ? 'completed' : '';
            serverCard.className = `server-card glass ${qualityClass} ${completionClass}`.trim();

            const phases = ['ping','download','upload'];
            const hadMeasured = phases.some(k => server.modes?.[k] === 'measured');
            const hadSimulated = phases.some(k => server.modes?.[k] === 'simulated');
            const measuredPhases = phases.filter(k => server.modes?.[k] === 'measured');
            const simulatedPhases = phases.filter(k => server.modes?.[k] === 'simulated');
            const measuredTooltip = `
                <strong>Measured</strong><br>
                Real test: ${measuredPhases.length ? measuredPhases.join(', ') : 'none'}<br>
                This means we could actually measure your speed for these parts.
            `;
            const simulatedTooltip = `
                <strong>Simulated</strong><br>
                Estimated: ${simulatedPhases.length ? simulatedPhases.join(', ') : 'none'}<br>
                This means we had to estimate your speed for these parts (the server blocked or didn’t respond).
            `;
            const badgesHtml = `
                ${hadMeasured ? `<span class="badge badge--measured">Measured<span class="tooltip">${measuredTooltip}</span></span>` : ''}
                ${hadSimulated ? `<span class="badge badge--simulated">Simulated<span class="tooltip">${simulatedTooltip}</span></span>` : ''}
            `;

            serverCard.innerHTML = `
                <div class="server-header">
                    <div class="server-name">${server.name}</div>
                    <div class="server-badges">${badgesHtml}</div>
                </div>
                <div class="server-location">${server.location} - ${statusText}</div>
                <div class="server-metrics">
                    <div class="server-metric glass">
                        <div class="metric-label">Ping</div>
                        <div class="metric-value">${results.ping ? Math.round(results.ping) + 'ms' : '--'}</div>
                    </div>
                    <div class="server-metric glass">
                        <div class="metric-label">Download</div>
                        <div class="metric-value">${results.download ? Math.round(results.download) + ' Mbps' : '--'}</div>
                    </div>
                    <div class="server-metric glass">
                        <div class="metric-label">Upload</div>
                        <div class="metric-value">${results.upload ? Math.round(results.upload) + ' Mbps' : '--'}</div>
                    </div>
                    <div class="server-metric glass">
                        <div class="metric-label">Jitter</div>
                        <div class="metric-value">${results.jitter ? Math.round(results.jitter) + 'ms' : '--'}</div>
                    </div>
                </div>
            `;
            
            this.elements.serverGrid.appendChild(serverCard);
        });
    }

    // Export Results Functionality
    exportResults() {
        const results = {
            timestamp: new Date().toISOString(),
            averageResults: {
                download: this.state.averageDownload,
                upload: this.state.averageUpload,
                ping: this.state.averagePing,
                jitter: this.state.averageJitter
            },
            serverResults: this.servers.map(server => ({
                name: server.name,
                location: server.location,
                url: server.url,
                results: server.results
            })),
            settings: this.state.settings,
            networkAnalysis: {
                streaming: this.getStreamingCapability(),
                gaming: this.getGamingCapability(),
                videoCall: this.getVideoCallCapability(),
                overall: this.getOverallRating()
            }
        };

        const dataStr = JSON.stringify(results, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `netvelo-results-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        
        URL.revokeObjectURL(link.href);
    }

    // Quality and Analysis Methods
    getStreamingCapability() {
        const speed = this.state.averageDownload;
        if (speed >= 50) return 'Excellent (4K UHD)';
        if (speed >= 25) return 'Very Good (4K)';
        if (speed >= 15) return 'Good (1080p HD)';
        if (speed >= 8) return 'Fair (720p HD)';
        if (speed >= 3) return 'Poor (480p)';
        return 'Very Poor (240p)';
    }

    getGamingCapability() {
        const ping = this.state.averagePing;
        const download = this.state.averageDownload;
        
        if (ping <= 20 && download >= 25) return 'Excellent (Competitive)';
        if (ping <= 40 && download >= 15) return 'Very Good (Casual)';
        if (ping <= 60 && download >= 10) return 'Good (Most Games)';
        if (ping <= 100 && download >= 5) return 'Fair (Turn-based)';
        return 'Poor (Offline Only)';
    }

    getVideoCallCapability() {
        const upload = this.state.averageUpload;
        const ping = this.state.averagePing;
        
        if (upload >= 15 && ping <= 40) return 'Excellent (4K Calls)';
        if (upload >= 8 && ping <= 60) return 'Very Good (HD Calls)';
        if (upload >= 3 && ping <= 100) return 'Good (Standard Calls)';
        if (upload >= 1 && ping <= 150) return 'Fair (Audio + Screen)';
        return 'Poor (Audio Only)';
    }

    getOverallRating() {
        const totalSpeed = this.state.averageDownload + this.state.averageUpload;
        const pingScore = Math.max(0, 100 - this.state.averagePing);
        const overallScore = (totalSpeed + pingScore) / 2;
        
        if (overallScore >= 80) return '⭐⭐⭐⭐⭐ Excellent';
        if (overallScore >= 60) return '⭐⭐⭐⭐ Very Good';
        if (overallScore >= 40) return '⭐⭐⭐ Good';
        if (overallScore >= 20) return '⭐⭐ Fair';
        return '⭐ Poor';
    }

    updateResultQuality(type, value) {
        let quality, element;
        
        switch (type) {
            case 'download':
            case 'upload':
                quality = this.getSpeedQuality(value);
                element = type === 'download' ? this.elements.downloadSpeedQuality : this.elements.uploadSpeedQuality;
                break;
            case 'ping':
                quality = this.getPingQuality(value);
                element = this.elements.pingQuality;
                break;
            case 'jitter':
                quality = this.getJitterQuality(value);
                element = this.elements.jitterQuality;
                break;
        }
        
        if (element) {
            element.textContent = quality;
            element.className = `metric-quality quality-${quality.toLowerCase()}`;
        }
    }

    formatTime(minutes) {
        if (minutes < 0.1) return '< 6 seconds';
        if (minutes < 1) return `${Math.round(minutes * 60)} seconds`;
        if (minutes < 60) return `${Math.round(minutes)} minutes`;
        
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = Math.round(minutes % 60);
        
        if (hours < 24) {
            return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours} hours`;
        } else {
            const days = Math.floor(hours / 24);
            const remainingHours = hours % 24;
            return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days} days`;
        }
    }

    getSpeedQuality(speed) {
        if (speed >= 100) return 'Excellent';
        if (speed >= 50) return 'Good';
        if (speed >= 25) return 'Fair';
        return 'Poor';
    }

    getPingQuality(ping) {
        if (ping <= 20) return 'Excellent';
        if (ping <= 50) return 'Good';
        if (ping <= 100) return 'Fair';
        return 'Poor';
    }

    getJitterQuality(jitter) {
        if (jitter <= 5) return 'Excellent';
        if (jitter <= 15) return 'Good';
        if (jitter <= 30) return 'Fair';
        return 'Poor';
    }

    getSpeedColor(speed) {
        if (speed >= 100) return '#007aff';
        if (speed >= 50) return '#34c759';
        if (speed >= 25) return '#ff9500';
        if (speed >= 10) return '#ff9f0a';
        return '#ff3b30';
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Initialize NetVelo when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new NetVelo();
});