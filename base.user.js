// ==UserScript==
// @name         Youtube short remover
// @namespace    http://tampermonkey.net/
// @version      base.1.6.1
// @description  Removes Youtube shorts from search results and watch page, but without a configuration menu.
// @author       Mr_Comand
// @license      MIT
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=youtube.com
// @updateURL    https://raw.githubusercontent.com/Mr-Comand/youtube-shorts-remover-tampermonkey/main/base.user.js
// @downloadURL  https://raw.githubusercontent.com/Mr-Comand/youtube-shorts-remover-tampermonkey/main/base.user.js
// @grant        none
// ==/UserScript==


(function () {
    'use strict';
    // Configuration variables with default values
    var config = {
        c_removeFormStartPage: true,
        c_removeFormSubscriptionFeed: true,
        c_removeFormAllFeeds: true, // except SubscriptionFeed
        c_removeFormFollowUp: true,
        c_removeFormChannel: true,
        c_removeSidebar: true,
        c_disableShortPage: true,
        c_shortPageToWatchPage: false,
        c_disableShortPageScrolling: true,
        c_removeFormSearch: true,
        c_consoleColor: '#33bd52',
    };
    log("Configuration:");
    log("c_removeFormStartPage", config.c_removeFormStartPage);
    log("c_removeFormSubscriptionFeed", config.c_removeFormSubscriptionFeed);
    log("c_removeFormAllFeeds", config.c_removeFormAllFeeds);
    log("c_removeFormFollowUp", config.c_removeFormFollowUp);
    log("c_removeFormChannel", config.c_removeFormChannel);
    log("c_removeSidebar", config.c_removeSidebar);
    log("c_removeFormSearch", config.c_removeFormSearch);
    log("c_disableShortPage", config.c_disableShortPage);
    log("c_shortPageToWatchPage", config.c_shortPageToWatchPage);
    log("c_disableShortPageScrolling", config.c_disableShortPageScrolling);
    log("c_consoleColor", config.c_consoleColor);
    log("============================");

    function log(...args) {
        const message = args.map(arg => String(arg)).join(' ');
        console.log('%c[ShortsRemover] ' + message, 'color: ' + config.c_consoleColor);
    }


    // Define the regex pattern for the YouTube start page
    var youtubeStartPagePattern = /^https?:\/\/(www\.|m\.)?youtube\.com\/?$/;

    // Define the regex pattern for the all YouTube feed pages
    //https://www.youtube.com/feed/*
    var youtubeFeedPagePattern = /^https?:\/\/(www\.|m\.)?youtube\.com\/((feed)|(gaming))(?!\/subscriptions.*).*$/;

    // Define the regex pattern for the YouTube subscriptions feed page
    //https://www.youtube.com/feed/subscriptions
    var youtubeSubscriptionsPagePattern = /^https?:\/\/(www\.|m\.)?youtube\.com\/feed\/subscriptions\/?$/;

    // Define the regex pattern for the YouTube watch pages
    //https://www.youtube.com/watch?v=*
    var youtubeWatchPagePattern = /^https?:\/\/(www\.|m\.)?youtube\.com\/watch\/?.*$/;


    // Define the regex pattern for the YouTube shorts pages
    //https://www.youtube.com/shorts/*
    var youtubeShortPagePattern = /^https?:\/\/(www\.|m\.)?youtube\.com\/shorts\/(.*)$/;

    // Define the regex pattern for the YouTube search page
    //https://www.youtube.com/shorts/*
    var youtubeSearchPagePattern = /^https?:\/\/(www\.|m\.)?youtube\.com\/results.*$/;

    // Define the regex pattern for the YouTube channel pages
    //https://www.youtube.com/LinusTechTips or https://www.youtube.com/@LinusTechTips ...
    var youtubeChannelPagePattern = /^https?:\/\/(www\.|m\.)?youtube\.com\/(?!feed.*)(?!watch.*)(?!short.*)(?!playlist.*)(?!podcasts.*)(?!gaming.*)(?!results.*).+$/;
    // Define the regex pattern for the YouTube channel short pages
    //https://www.youtube.com/LinusTechTips/shorts or https://www.youtube.com/@LinusTechTips/shorts ...
    var youtubeChannelShortsPagePattern = /^(https?:\/\/(?:www\.|m\.)?youtube\.com\/(?!feed.*)(?!watch.*)(?!short.*)(?!playlist.*)(?!podcasts.*)(?!gaming.*)(?!results.*).+)\/shorts\/?$/;

    if (config.c_disableShortPageScrolling) {
        // Function to handle the custom scroll event
        function handleScroll(event) {
            if (youtubeShortPagePattern.test(window.location.href)) {
                // If the event started inside the comments or an engagement panel, allow it.
                if (event.target && event.target.closest && (event.target.closest('#comments') || event.target.closest('ytd-engagement-panel-section-list-renderer') || event.target.closest('ytm-engagement-panel-section-list-renderer'))) {
                    return;
                }
                // Your custom scroll handling code goes here
                log("Scrolling is disabled.");
                sendToHome();
                // Prevent the default scroll behavior to disable other scroll listeners
                event.preventDefault();
                // Add a scroll listener to the window
            }
        }
        window.addEventListener('scroll', handleScroll);
        window.addEventListener('wheel', handleScroll);
        window.addEventListener('touchmove', handleScroll, { passive: false });
    }

    function removeShorts() {

        // Get the current URL
        var currentURL = window.location.href;
        if (config.c_removeSidebar) {
            removeSidebarElement();
        }
        // Check if the current URL matches the YouTube short page URL pattern
        if (youtubeShortPagePattern.test(currentURL) && config.c_shortPageToWatchPage) {
            log("Shorts page detected. Trying to redirect to watch page.");
            const match = currentURL.match(youtubeShortPagePattern)
            if (match)
                window.location.href = window.location.origin + "/watch?v=" + match[2];
            else {
                log("Unable to find shorts id for redirect.");
                sendToHome();
            }
            return;
        }

        // Check if the current URL matches the YouTube short page URL pattern
        if (youtubeShortPagePattern.test(currentURL) && config.c_disableShortPage) {
            // URL & config matches
            sendToHome();
            log("Shorts page detected.");
        }

        // Check if the current URL matches the YouTube start page URL pattern
        if (youtubeStartPagePattern.test(currentURL) && config.c_removeFormStartPage) {
            // URL & config matches
            removeFormVideoOverview();
            log("Shorts removed from Startpage.");
        }
        // Check if the current URL matches the YouTube feed page URL pattern
        if (youtubeFeedPagePattern.test(currentURL) && config.c_removeFormAllFeeds) {
            // URL & config matches
            removeReelShelfRenderer();
            removeFormVideoOverview();
            log("Shorts removed from Feed.");
        }

        // Check if the current URL matches the YouTube subscriptions feed page URL pattern
        if (youtubeSubscriptionsPagePattern.test(currentURL) && config.c_removeFormSubscriptionFeed) {
            // URL & config matches
            removeFormVideoOverview();
            log("Shorts removed from subscriptions.");
        }

        // Check if the current URL matches the YouTube watch page URL pattern
        if (youtubeWatchPagePattern.test(currentURL) && config.c_removeFormFollowUp) {
            // URL & config matches
            removeReelShelfRenderer();
        }
        if (youtubeChannelPagePattern.test(currentURL) && config.c_removeFormChannel) {
            const match = youtubeChannelShortsPagePattern.exec(currentURL);
            if (match) {
                window.location.href = match[1];
            }
            // URL & config matches
            removeReelShelfRenderer();
            removeFormVideoOverview();
            // Select all elements with tab-title Shorts
            var elementsToRemove = document.querySelectorAll('[tab-title="Shorts"]');

            // Loop through each selected element and remove it
            elementsToRemove.forEach(function (element) {
                if (element.style.display !== "none") element.style.display = "none";
            });

            log("Shorts removed from channel.");
            return;
        }
        if (youtubeSearchPagePattern.test(currentURL) && config.c_removeFormSearch) {
            // URL & config matches
            removeReelShelfRenderer();
            removeFormVideoOverview();
            removeByUrl();
            return;
        }

    }


    // Remove shorts on videoOverview
    function removeFormVideoOverview() {
        // Select all elements with a specific attribute
        var elementsToRemove = document.querySelectorAll('[is-shorts],[is-reel-item-style-avatar-circle],ytd-reel-item-renderer,ytm-reel-item-renderer,ytm-shorts-lockup-view-model,ytm-shorts-lockup-view-model-v2,ytm-reel-shelf-renderer,ytm-rich-section-renderer:has(ytm-shorts-lockup-view-model,ytm-shorts-lockup-view-model-v2,ytm-reel-shelf-renderer)');

        // Loop through each selected element and remove it
        elementsToRemove.forEach(function (element) {
            removeElement(element);
        });

    }

    //Remove Sidebar Element Shorts
    function removeSidebarElement() {
        // Select all elements with a title Shorts and specific class names
        var elementsToRemove = document.querySelectorAll('.yt-simple-endpoint[title="Shorts"]');


        // Loop through each selected element and remove the parent
        elementsToRemove.forEach(function (element) {
            element.parentNode.parentNode.removeChild(element.parentNode);
        });

        // Mobile (m.youtube.com) bottom navigation Shorts tab
        document.querySelectorAll('ytm-pivot-bar-item-renderer:has(.pivot-shorts)').forEach(function (element) {
            removeElement(element);
        });
    }


    //Remove shorts from video recommendations of a video
    function removeReelShelfRenderer() {
        // Select all "ytd-reel-shelf-renderer" elements
        var elementsToRemove = document.querySelectorAll('ytd-reel-shelf-renderer,grid-shelf-view-model,ytm-reel-shelf-renderer,ytm-rich-section-renderer:has(ytm-shorts-lockup-view-model,ytm-shorts-lockup-view-model-v2,ytm-reel-shelf-renderer)');

        // Loop through each selected element and remove it
        elementsToRemove.forEach(function (element) {
            removeElement(element);
        });
    }
    function removeByUrl() {
        // Select all "ytd-reel-shelf-renderer" elements
        var elementsToRemove = document.querySelectorAll('ytd-video-renderer:has([href*="/shorts/"]),ytm-video-with-context-renderer:has([href*="/shorts/"]),ytm-compact-video-renderer:has([href*="/shorts/"])');

        // Loop through each selected element and remove it
        elementsToRemove.forEach(function (element) {
            removeElement(element);
        });
    }
    // On mobile, hide instead of removing: the m.youtube.com feed keeps references to its
    // items and stops loading more videos when they are removed from the DOM.
    function removeElement(element) {
        if (isMobile) {
            if (element.style.display !== "none") element.style.setProperty("display", "none", "important");
        } else if (element.parentNode) {
            element.parentNode.removeChild(element);
        }
    }
    function sendToHome() {
        window.location.href = window.location.origin + "/";
    }


    let progress = null;
    let timeoutId;
    let mobileTimeoutId = null;
    // m.youtube.com has no #page-manager, so observe the mobile app root instead
    const isMobile = document.querySelector('#page-manager') == null;
    function handleMutations(mutationsList, observer) {
        if (progress == null) {
            progress = document.querySelector('yt-page-navigation-progress>#progress');
            if (progress != null) {
                observer.observe(progress, config_observer);
                log("Added observer");
            }
        }
        if (isMobile) {
            // Throttle instead of debounce: the mobile app mutates constantly (e.g. inline previews).
            if (mobileTimeoutId == null) {
                mobileTimeoutId = setTimeout(() => {
                    mobileTimeoutId = null;
                    removeShorts();
                }, 300);
            }
            return;
        }
        for (let mutation of mutationsList) {
            if (mutation.target.id == "progress") {
                clearTimeout(timeoutId);
                timeoutId = setTimeout(() => {
                    // Run your script here after all changes are done
                    removeShorts();
                    log("All Shorts are removed, detected by progress bar.");
                }, 500);
                break;
            }
            if (mutation.target.tagName == "YTD-VIDEO-RENDERER") {
                clearTimeout(timeoutId);
                timeoutId = setTimeout(() => {
                    // Run your script here after all changes are done
                    removeShorts();
                    log("All Shorts are removed, detected by video renderer.");
                }, 500);
                break;
            }
            //console.log('Changes detected',mutation.type, mutation.target,mutation);
            if (mutation.target.parentElement == null) { } else
                if (mutation.target.parentElement.id === "page-manager" || (mutation.target.parentElement.id == "primary")) {
                    // console.log('Changes detected', mutationsList);
                    //console.log('Changes detected in ytd-page-manager');
                    // Your code to execute when ytd-page-manager changes goes here
                    clearTimeout(timeoutId);
                    timeoutId = setTimeout(() => {
                        // Run your script here after all changes are done
                        removeShorts();
                        log("All Shorts are removed, detected by page-manager.");
                    }, 500); // Adjust the timeout duration as needed
                    //end loop if one change is a direct child of #page-manager
                    break;
                }
        }
    }


    // Create a MutationObserver instance
    const observer = new MutationObserver(handleMutations);

    // Select the target node
    const targetNode = document.querySelector('#page-manager') || document.querySelector('ytm-app') || document.body;
    // yt-page-navigation-progress#progress
    // Options for the observer (which mutations to observe)
    const config_observer = { childList: true, attributes: true, subtree: true, };
    // Start observing the target node for configured mutations
    // Mobile: only react to added/removed nodes; attribute changes (e.g. inline previews) are constant there
    observer.observe(targetNode, isMobile ? { childList: true, subtree: true } : config_observer);

    removeShorts();
    if (config.c_removeSidebar) {
        removeSidebarElement();
    }
})();