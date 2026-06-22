/**
 * Client-side logic for BigQuery Release Notes Explorer & Tweet Dashboard
 */

document.addEventListener('DOMContentLoaded', () => {
    // State management
    let releaseItems = [];
    let filteredItems = [];
    let selectedItem = null;
    let currentFilterType = 'all';
    let currentSearchQuery = '';
    let currentSortOrder = 'newest';
    let activeStyle = 'feature';

    // DOM Elements
    const loader = document.getElementById('loader');
    const cardsContainer = document.getElementById('release-notes-container');
    const emptyState = document.getElementById('empty-state');
    const refreshBtn = document.getElementById('refresh-btn');
    const searchInput = document.getElementById('search-input');
    const typeFilters = document.getElementById('type-filters');
    const sortSelect = document.getElementById('sort-select');
    const itemsCountBadge = document.getElementById('items-count-badge');
    const lastUpdatedText = document.getElementById('last-updated-text');
    const clearSearchBtn = document.getElementById('clear-search-btn');

    // Composer Elements
    const selectPrompt = document.getElementById('select-prompt');
    const composerForm = document.getElementById('composer-form');
    const composerItemBadge = document.getElementById('composer-item-badge');
    const composerItemDate = document.getElementById('composer-item-date');
    const composerItemTitle = document.getElementById('composer-item-title');
    const tweetTextarea = document.getElementById('tweet-text');
    const charCount = document.getElementById('char-count');
    const charProgressBar = document.getElementById('char-progress-bar');
    const charWarning = document.getElementById('char-warning');
    const copyTweetBtn = document.getElementById('copy-tweet-btn');
    const postTweetBtn = document.getElementById('post-tweet-btn');
    const styleSelector = document.querySelector('.style-selector');
    const hashtagCbList = document.querySelectorAll('.hashtag-cb');

    // Toast Element
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');

    // Initialize progress ring circumference (2 * PI * r) where r = 12
    const ringRadius = 12;
    const ringCircumference = 2 * Math.PI * ringRadius;
    charProgressBar.style.strokeDasharray = `${ringCircumference} ${ringCircumference}`;
    charProgressBar.style.strokeDashoffset = ringCircumference;

    // Fetch Release Notes from API
    async function fetchReleases(forceRefresh = false) {
        setLoadingState(true);
        try {
            const url = forceRefresh ? '/api/releases?refresh=true' : '/api/releases';
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            
            releaseItems = data.items || [];
            
            // Format Last Updated Text
            const lastFetched = new Date(data.last_fetched);
            const formattedTime = lastFetched.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const sourceInfo = data.source === 'cache' ? ' (cached)' : '';
            lastUpdatedText.innerHTML = `<i class="fa-regular fa-clock"></i> Updated at ${formattedTime}${sourceInfo}`;
            
            applyFiltersAndRender();
        } catch (error) {
            console.error('Failed to load release notes:', error);
            showToast('Error loading updates. Please try again.', 'error');
            setLoadingState(false);
            
            // Show empty state with error details if zero items
            if (releaseItems.length === 0) {
                emptyState.querySelector('h3').textContent = "Failed to load release notes";
                emptyState.querySelector('p').textContent = error.message || "Network error occurred.";
                emptyState.classList.remove('hidden');
            }
        }
    }

    // Set loading state in UI
    function setLoadingState(isLoading) {
        if (isLoading) {
            loader.classList.remove('hidden');
            cardsContainer.classList.add('hidden');
            emptyState.classList.add('hidden');
            
            // Rotate refresh button icon
            refreshBtn.querySelector('i').classList.add('fa-spin');
            refreshBtn.disabled = true;
        } else {
            loader.classList.add('hidden');
            // Rotate reset
            refreshBtn.querySelector('i').classList.remove('fa-spin');
            refreshBtn.disabled = false;
        }
    }

    // Sort, Search and Filter Notes
    function applyFiltersAndRender() {
        filteredItems = [...releaseItems];

        // 1. Filter by Type
        if (currentFilterType !== 'all') {
            filteredItems = filteredItems.filter(item => 
                item.type.toLowerCase() === currentFilterType.toLowerCase()
            );
        }

        // 2. Filter by Search Query
        if (currentSearchQuery.trim()) {
            const query = currentSearchQuery.toLowerCase().trim();
            filteredItems = filteredItems.filter(item => 
                item.title.toLowerCase().includes(query) ||
                item.type.toLowerCase().includes(query) ||
                item.content_text.toLowerCase().includes(query) ||
                item.date.toLowerCase().includes(query)
            );
        }

        // 3. Sort Order
        filteredItems.sort((a, b) => {
            const dateA = new Date(a.updated);
            const dateB = new Date(b.updated);
            if (currentSortOrder === 'newest') {
                return dateB - dateA;
            } else {
                return dateA - dateB;
            }
        });

        // Update count badge
        itemsCountBadge.textContent = `${filteredItems.length} item${filteredItems.length === 1 ? '' : 's'}`;

        renderCards();
    }

    // Render Cards in Container
    function renderCards() {
        cardsContainer.innerHTML = '';
        setLoadingState(false);

        if (filteredItems.length === 0) {
            cardsContainer.classList.add('hidden');
            emptyState.classList.remove('hidden');
            return;
        }

        emptyState.classList.add('hidden');
        cardsContainer.classList.remove('hidden');

        filteredItems.forEach(item => {
            const card = document.createElement('article');
            const typeClass = `type-${item.type.toLowerCase()}`;
            const badgeClass = `badge-${item.type.toLowerCase()}`;
            const isSelected = selectedItem && selectedItem.id === item.id;
            
            card.className = `release-card ${typeClass} ${isSelected ? 'selected' : ''}`;
            card.dataset.id = item.id;
            
            // Format content snippet for card title brief
            // Strip any leftover HTML tags for safety
            const cleanText = item.content_text.replace(/\s+/g, ' ');
            const summaryText = cleanText.length > 180 ? cleanText.substring(0, 180) + '...' : cleanText;

            card.innerHTML = `
                <div class="card-header">
                    <div class="card-meta">
                        <span class="badge ${badgeClass}">${item.type}</span>
                        <time class="card-date" datetime="${item.updated}"><i class="fa-regular fa-calendar-days"></i> ${item.date}</time>
                    </div>
                    <a href="${item.link}" target="_blank" class="card-link" title="Open source documentation" onclick="event.stopPropagation();">
                        <i class="fa-solid fa-arrow-up-right-from-square"></i>
                    </a>
                </div>
                <div class="card-content">
                    ${item.content_html}
                </div>
                <div class="select-indicator">
                    <i class="fa-solid fa-arrow-pointer"></i>
                    <span>${isSelected ? 'Selected' : 'Select'}</span>
                </div>
            `;

            // Card Click Handler
            card.addEventListener('click', () => selectReleaseItem(item));
            
            cardsContainer.appendChild(card);
        });
    }

    // Select release note item
    function selectReleaseItem(item) {
        selectedItem = item;
        
        // Remove previous selected class & add to current card
        document.querySelectorAll('.release-card').forEach(card => {
            if (card.dataset.id === item.id) {
                card.classList.add('selected');
                card.querySelector('.select-indicator span').textContent = 'Selected';
            } else {
                card.classList.remove('selected');
                const indicatorSpan = card.querySelector('.select-indicator span');
                if (indicatorSpan) indicatorSpan.textContent = 'Select';
            }
        });

        // Hide prompt and display composer form
        selectPrompt.classList.add('hidden');
        composerForm.classList.remove('hidden');

        // Populate composer header brief
        composerItemBadge.className = `badge badge-${item.type.toLowerCase()}`;
        composerItemBadge.textContent = item.type;
        composerItemDate.textContent = item.date;
        
        // Extract 60 chars of title for header
        const cleanContent = item.content_text.replace(/\s+/g, ' ');
        composerItemTitle.textContent = cleanContent.length > 60 ? cleanContent.substring(0, 60) + '...' : cleanContent;

        // Auto-generate tweet draft
        generateTweetDraft();
        
        // Smooth scroll composer into view on mobile screens
        if (window.innerWidth <= 1024) {
            composerForm.scrollIntoView({ behavior: 'smooth' });
        }
    }

    // Build the Tweet text based on styles and inputs
    function generateTweetDraft() {
        if (!selectedItem) return;

        const date = selectedItem.date;
        const type = selectedItem.type;
        const link = selectedItem.link;
        
        // 1. Gather Selected Hashtags
        const activeHashtags = [];
        hashtagCbList.forEach(cb => {
            if (cb.checked) activeHashtags.push(cb.value);
        });
        const hashtagsStr = activeHashtags.join(' ');

        // 2. Clean content text (remove HTML tags, simplify spaces)
        let rawContentText = selectedItem.content_text
            .replace(/\s+/g, ' ')  // Collapse whitespaces
            .trim();

        // 3. Setup template wrappers
        let tweetPrefix = '';
        let tweetSuffix = `\n\n🔗 Details: ${link}`;
        if (hashtagsStr) {
            tweetSuffix += `\n${hashtagsStr}`;
        }

        switch (activeStyle) {
            case 'feature':
                tweetPrefix = `🚀 New in #BigQuery (${date}):\n`;
                break;
            case 'announcement':
                tweetPrefix = `📣 BigQuery Update (${date}):\n`;
                break;
            case 'hype':
                tweetPrefix = `🔥 Huge update for BigQuery! (${date})\n👉 `;
                break;
            case 'short':
                tweetPrefix = `[${type}] BigQuery (${date}):\n`;
                break;
            default:
                tweetPrefix = `[${type}] BigQuery (${date}):\n`;
        }

        // Calculate available size for core release content (280 max characters in a tweet)
        const fixedPartsLength = tweetPrefix.length + tweetSuffix.length;
        const maxContentLength = 280 - fixedPartsLength;

        // Truncate content text if needed
        let finalContent = rawContentText;
        if (rawContentText.length > maxContentLength) {
            // Subtracting 3 chars for the '...' ellipsis
            finalContent = rawContentText.substring(0, maxContentLength - 3).trim() + '...';
        }

        // Combine into full draft
        const fullTweet = tweetPrefix + finalContent + tweetSuffix;
        
        // Populate text area
        tweetTextarea.value = fullTweet;
        updateCharCounter();
    }

    // Update Live Character Counter & Limit UI Visuals
    function updateCharCounter() {
        const currentText = tweetTextarea.value;
        const currentLength = currentText.length;
        
        charCount.textContent = currentLength;

        // Calculate progress circle stroke offset
        const percentage = Math.min(currentLength / 280, 1);
        const strokeOffset = ringCircumference - (percentage * ringCircumference);
        charProgressBar.style.strokeDashoffset = strokeOffset;

        // Styling based on limits
        if (currentLength > 280) {
            charCount.style.color = 'var(--color-danger)';
            charProgressBar.style.stroke = 'var(--color-danger)';
            charWarning.classList.remove('hidden');
            postTweetBtn.classList.add('disabled');
            postTweetBtn.style.pointerEvents = 'none';
            postTweetBtn.style.opacity = '0.5';
        } else {
            charCount.style.color = currentLength >= 260 ? 'var(--color-warning)' : 'var(--text-primary)';
            charProgressBar.style.stroke = currentLength >= 260 ? 'var(--color-warning)' : 'var(--color-primary)';
            charWarning.classList.add('hidden');
            postTweetBtn.classList.remove('disabled');
            postTweetBtn.style.pointerEvents = 'auto';
            postTweetBtn.style.opacity = '1';
        }

        // Update Tweet Button URL Scheme
        const encodedText = encodeURIComponent(currentText);
        postTweetBtn.href = `https://twitter.com/intent/tweet?text=${encodedText}`;
    }

    // Copy Tweet Draft to Clipboard
    async function copyTweetToClipboard() {
        const text = tweetTextarea.value;
        try {
            await navigator.clipboard.writeText(text);
            showToast('Tweet copied to clipboard!', 'success');
        } catch (err) {
            console.error('Failed to copy text: ', err);
            showToast('Failed to copy tweet.', 'error');
        }
    }

    // Show Toast Notification
    function showToast(message, type = 'success') {
        toastMessage.textContent = message;
        
        if (type === 'error') {
            toast.style.borderColor = 'var(--color-danger)';
            toast.querySelector('.toast-icon').className = 'fa-solid fa-circle-xmark toast-icon';
            toast.querySelector('.toast-icon').style.color = 'var(--color-danger)';
        } else {
            toast.style.borderColor = 'var(--color-success)';
            toast.querySelector('.toast-icon').className = 'fa-solid fa-circle-check toast-icon';
            toast.querySelector('.toast-icon').style.color = 'var(--color-success)';
        }

        toast.classList.remove('hidden');
        
        // Auto dismiss after 2.5 seconds
        setTimeout(() => {
            toast.classList.add('hidden');
        }, 2500);
    }

    // EVENT LISTENERS

    // Refresh Button Click
    refreshBtn.addEventListener('click', () => fetchReleases(true));

    // Live Search Input (with simple debounce)
    let searchDebounceTimer;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
            currentSearchQuery = e.target.value;
            applyFiltersAndRender();
        }, 150);
    });

    // Clear Search Input Button
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        currentSearchQuery = '';
        applyFiltersAndRender();
    });

    // Filter Buttons (Tag clicks)
    typeFilters.addEventListener('click', (e) => {
        if (e.target.classList.contains('filter-tag')) {
            // Toggle active styling
            document.querySelectorAll('.filter-tag').forEach(tag => tag.classList.remove('active'));
            e.target.classList.add('active');
            
            currentFilterType = e.target.dataset.type;
            applyFiltersAndRender();
        }
    });

    // Sort Dropdown Change
    sortSelect.addEventListener('change', (e) => {
        currentSortOrder = e.target.value;
        applyFiltersAndRender();
    });

    // Style Template Button clicks inside composer
    styleSelector.addEventListener('click', (e) => {
        const btn = e.target.closest('.style-btn');
        if (btn) {
            document.querySelectorAll('.style-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeStyle = btn.dataset.style;
            generateTweetDraft();
        }
    });

    // Hashtags Checkbox Toggles
    hashtagCbList.forEach(cb => {
        cb.addEventListener('change', () => {
            generateTweetDraft();
        });
    });

    // Manual Edit on Draft Textarea
    tweetTextarea.addEventListener('input', () => {
        updateCharCounter();
    });

    // Copy Content Click
    copyTweetBtn.addEventListener('click', copyTweetToClipboard);

    // Initial load
    fetchReleases();
});
