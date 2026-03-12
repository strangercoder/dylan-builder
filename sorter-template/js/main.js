(function () {
  'use strict';

  /**
   * Consolidated state object - all sorter globals live here.
   * Note: innerHTML usage throughout is intentional - all data originates from
   * the local data.js file, not from external user input.
   */
  const state = {
    characterData: [],
    characterDataToSort: [],
    options: [],
    currentVersion: '',
    optTaken: [],
    timestamp: 0,
    timeTaken: 0,
    choices: '',
    optStr: '',
    suboptStr: '',
    timeError: false,
    sortedIndexList: [],
    recordDataList: [],
    parentIndexList: [],
    tiedDataList: [],
    leftIndex: 0,
    leftInnerIndex: 0,
    rightIndex: 0,
    rightInnerIndex: 0,
    battleNo: 1,
    sortedNo: 0,
    pointer: 0,
    sortedIndexListPrev: [],
    recordDataListPrev: [],
    parentIndexListPrev: [],
    tiedDataListPrev: [],
    leftIndexPrev: 0,
    leftInnerIndexPrev: 0,
    rightIndexPrev: 0,
    rightInnerIndexPrev: 0,
    battleNoPrev: 1,
    sortedNoPrev: 0,
    pointerPrev: 0,
    finalCharacters: [],
    loading: false,
    totalBattles: 0,
    sorterURL: window.location.host + window.location.pathname,
    storedSaveType: ''
  };

  var dom = {};

  function cacheDom() {
    dom.startBtn        = document.querySelector('.starting.start.button');
    dom.loadBtn         = document.querySelector('.starting.load.button');
    dom.loadingBtn      = document.querySelector('.loading.button');
    dom.tieBtn          = document.querySelector('.sorting.tie.button');
    dom.undoBtn         = document.querySelector('.sorting.undo.button');
    dom.saveBtn         = document.querySelector('.sorting.save.button');
    dom.finSaveBtn      = document.querySelector('.finished.save.button');
    dom.finImgBtn       = document.querySelector('.finished.getimg.button');
    dom.finListBtn      = document.querySelector('.finished.list.button');
    dom.clearSave       = document.querySelector('.clearsave');
    dom.progress        = document.querySelector('.progress');
    dom.progressBattle  = document.querySelector('.progressbattle');
    dom.progressFill    = document.querySelector('.progressfill');
    dom.progressText    = document.querySelector('.progresstext');
    dom.leftImg         = document.querySelector('.left.sort.image');
    dom.rightImg        = document.querySelector('.right.sort.image');
    dom.leftText        = document.querySelector('.left.sort.text');
    dom.rightText       = document.querySelector('.right.sort.text');
    dom.options         = document.querySelector('.options');
    dom.imgSelector     = document.querySelector('.image.selector');
    dom.timeTaken       = document.querySelector('.time.taken');
    dom.results         = document.querySelector('.results');
    dom.podium          = document.querySelector('.podium');
    dom.info            = document.querySelector('.info');
    dom.startingBtns    = function () { return document.querySelectorAll('.starting.button'); };
    dom.sortingBtns     = function () { return document.querySelectorAll('.sorting.button'); };
    dom.finishedBtns    = function () { return document.querySelectorAll('.finished.button'); };
    dom.sortTexts       = function () { return document.querySelectorAll('.sort.text'); };
    dom.sortCards       = function () { return document.querySelectorAll('.sort.card'); };
  }

  function setHtml(el, html) { el.innerHTML = html; }

  function init() {
    cacheDom();

    state.storedSaveType = localStorage.getItem(state.sorterURL + '_saveType');

    dom.startBtn.addEventListener('click', start);
    dom.loadBtn.addEventListener('click', loadProgress);

    var leftCard = document.querySelector('.left.sort.card');
    var rightCard = document.querySelector('.right.sort.card');
    if (leftCard) leftCard.addEventListener('click', function () { pick('left'); });
    if (rightCard) rightCard.addEventListener('click', function () { pick('right'); });
    dom.leftImg.addEventListener('click', function () { pick('left'); });
    dom.rightImg.addEventListener('click', function () { pick('right'); });

    dom.tieBtn.addEventListener('click', function () { pick('tie'); });
    dom.undoBtn.addEventListener('click', undo);
    dom.saveBtn.addEventListener('click', function () { saveProgress('Progress'); });

    dom.finSaveBtn.addEventListener('click', function () { saveProgress('Last Result'); });
    dom.finImgBtn.addEventListener('click', generateImage);
    dom.finListBtn.addEventListener('click', generateTextList);

    dom.clearSave.addEventListener('click', clearProgress);

    document.addEventListener('keypress', function (ev) {
      if (state.timestamp && !state.timeTaken && !state.loading && state.choices.length === state.battleNo - 1) {
        switch (ev.key) {
          case 's': case '3':                     saveProgress('Progress'); break;
          case 'h': case 'ArrowLeft':             pick('left'); break;
          case 'l': case 'ArrowRight':            pick('right'); break;
          case 'k': case '1': case 'ArrowUp':     pick('tie'); break;
          case 'j': case '2': case 'ArrowDown':   undo(); break;
          default: break;
        }
      } else if (state.timeTaken && state.choices.length === state.battleNo - 1) {
        switch (ev.key) {
          case 'k': case '1': saveProgress('Last Result'); break;
          case 'j': case '2': generateImage(); break;
          case 's': case '3': generateTextList(); break;
          default: break;
        }
      } else {
        switch (ev.key) {
          case '1': case 's': case 'Enter': start(); break;
          case '2': case 'l':               loadProgress(); break;
          default: break;
        }
      }
    });

    dom.imgSelector.insertAdjacentElement('beforeend', document.createElement('select'));
    var selectEl = dom.imgSelector.querySelector('select');
    for (var i = 0; i <= 10; i++) {
      var opt = document.createElement('option');
      opt.value = i;
      opt.text = i;
      if (i === 3) opt.selected = 'selected';
      selectEl.insertAdjacentElement('beforeend', opt);
    }
    selectEl.addEventListener('input', function (e) {
      var imageNum = e.target.options[e.target.selectedIndex].value;
      result(Number(imageNum));
    });

    if (state.storedSaveType) {
      dom.loadBtn.querySelector('span').insertAdjacentText('beforeend', state.storedSaveType);
      dom.startingBtns().forEach(function (el) {
        el.style['grid-row'] = 'span 3';
        el.style.display = 'block';
      });
    }

    setLatestDataset();

    if (window.location.search.slice(1) !== '') decodeQuery();
  }

  function start() {
    state.characterDataToSort = state.characterData.slice(0);

    state.optTaken = [];

    state.options.forEach(function (opt) {
      if ('sub' in opt) {
        if (!document.getElementById('cbgroup-' + opt.key).checked) {
          state.optTaken.push(false);
        } else {
          var suboptArray = opt.sub.reduce(function (arr, val, idx) {
            arr.push(document.getElementById('cb-' + opt.key + '-' + idx).checked);
            return arr;
          }, []);
          state.optTaken.push(suboptArray);
        }
      } else {
        state.optTaken.push(document.getElementById('cb-' + opt.key).checked);
      }
    });

    state.optStr = '';
    state.suboptStr = '';

    state.optStr = state.optTaken
      .map(function (val) { return !!val; })
      .reduce(function (str, val) {
        str += val ? '1' : '0';
        return str;
      }, state.optStr);

    state.optTaken.forEach(function (val) {
      if (Array.isArray(val)) {
        state.suboptStr += '|';
        state.suboptStr += val.reduce(function (str, v) {
          str += v ? '1' : '0';
          return str;
        }, '');
      }
    });

    state.options.forEach(function (opt, index) {
      if ('sub' in opt) {
        if (state.optTaken[index]) {
          var subArray = state.optTaken[index].reduce(function (subList, subBool, subIndex) {
            if (subBool) subList.push(state.options[index].sub[subIndex].key);
            return subList;
          }, []);
          state.characterDataToSort = state.characterDataToSort.filter(function (char) {
            if (!(opt.key in char.opts)) console.warn('Warning: ' + opt.key + ' not set for ' + char.name + '.');
            return opt.key in char.opts && char.opts[opt.key].some(function (key) { return subArray.includes(key); });
          });
        }
      } else if (state.optTaken[index]) {
        state.characterDataToSort = state.characterDataToSort.filter(function (char) {
          return !char.opts[opt.key];
        });
      }
    });

    if (state.characterDataToSort.length < 2) {
      alert('Cannot sort with less than two items. Please reselect.');
      return;
    }

    state.timestamp = state.timestamp || new Date().getTime();
    if (new Date(state.timestamp) < new Date(state.currentVersion)) {
      state.timeError = true;
    }
    Math.seedrandom(state.timestamp);

    state.characterDataToSort = state.characterDataToSort
      .map(function (a) { return [Math.random(), a]; })
      .sort(function (a, b) { return a[0] - b[0]; })
      .map(function (a) { return a[1]; });

    state.recordDataList = state.characterDataToSort.map(function () { return 0; });
    state.tiedDataList = state.characterDataToSort.map(function () { return -1; });

    state.sortedIndexList[0] = state.characterDataToSort.map(function (val, idx) { return idx; });
    state.parentIndexList[0] = -1;

    var midpoint = 0;
    var marker = 1;

    for (var i = 0; i < state.sortedIndexList.length; i++) {
      if (state.sortedIndexList[i].length > 1) {
        var parent = state.sortedIndexList[i];
        midpoint = Math.ceil(parent.length / 2);

        state.sortedIndexList[marker] = parent.slice(0, midpoint);
        state.totalBattles += state.sortedIndexList[marker].length;
        state.parentIndexList[marker] = i;
        marker++;

        state.sortedIndexList[marker] = parent.slice(midpoint, parent.length);
        state.totalBattles += state.sortedIndexList[marker].length;
        state.parentIndexList[marker] = i;
        marker++;
      }
    }

    state.leftIndex = state.sortedIndexList.length - 2;
    state.rightIndex = state.sortedIndexList.length - 1;

    state.leftInnerIndex = 0;
    state.rightInnerIndex = 0;

    document.querySelectorAll('input[type=checkbox]').forEach(function (cb) { cb.disabled = true; });
    dom.startingBtns().forEach(function (el) { el.style.display = 'none'; });
    dom.loadingBtn.style.display = 'flex';
    dom.progress.style.display = 'block';
    state.loading = true;

    preloadImages().then(function () {
      state.loading = false;
      dom.loadingBtn.style.display = 'none';
      dom.sortingBtns().forEach(function (el) { el.style.display = 'block'; });
      dom.sortTexts().forEach(function (el) { el.style.display = 'block'; });
      dom.sortCards().forEach(function (el) { el.style.display = 'flex'; });
      display();
    });
  }

  function display() {
    var percent = Math.floor(state.sortedNo * 100 / state.totalBattles);
    var leftCharIndex = state.sortedIndexList[state.leftIndex][state.leftInnerIndex];
    var rightCharIndex = state.sortedIndexList[state.rightIndex][state.rightInnerIndex];
    var leftChar = state.characterDataToSort[leftCharIndex];
    var rightChar = state.characterDataToSort[rightCharIndex];

    var charNameDisp = function (char) {
      var tooltip = char.quote || '';
      return '<p title="' + tooltip + '">' + char.name + '</p>';
    };

    progressBar('Battle No. ' + state.battleNo, percent);

    dom.leftImg.src = leftChar.img;
    dom.rightImg.src = rightChar.img;

    setHtml(dom.leftText, charNameDisp(leftChar));
    setHtml(dom.rightText, charNameDisp(rightChar));

    if (state.choices.length !== state.battleNo - 1) {
      switch (Number(state.choices[state.battleNo - 1])) {
        case 0: pick('left'); break;
        case 1: pick('right'); break;
        case 2: pick('tie'); break;
        default: break;
      }
    } else {
      saveProgress('Autosave');
    }
  }

  function pick(sortType) {
    if ((state.timeTaken && state.choices.length === state.battleNo - 1) || state.loading) return;
    if (!state.timestamp) return start();

    state.sortedIndexListPrev = state.sortedIndexList.slice(0);
    state.recordDataListPrev = state.recordDataList.slice(0);
    state.parentIndexListPrev = state.parentIndexList.slice(0);
    state.tiedDataListPrev = state.tiedDataList.slice(0);

    state.leftIndexPrev = state.leftIndex;
    state.leftInnerIndexPrev = state.leftInnerIndex;
    state.rightIndexPrev = state.rightIndex;
    state.rightInnerIndexPrev = state.rightInnerIndex;
    state.battleNoPrev = state.battleNo;
    state.sortedNoPrev = state.sortedNo;
    state.pointerPrev = state.pointer;

    switch (sortType) {
      case 'left': {
        if (state.choices.length === state.battleNo - 1) state.choices += '0';
        recordData('left');
        while (state.tiedDataList[state.recordDataList[state.pointer - 1]] !== -1) {
          recordData('left');
        }
        break;
      }
      case 'right': {
        if (state.choices.length === state.battleNo - 1) state.choices += '1';
        recordData('right');
        while (state.tiedDataList[state.recordDataList[state.pointer - 1]] !== -1) {
          recordData('right');
        }
        break;
      }
      case 'tie': {
        if (state.choices.length === state.battleNo - 1) state.choices += '2';
        recordData('left');
        while (state.tiedDataList[state.recordDataList[state.pointer - 1]] !== -1) {
          recordData('left');
        }
        state.tiedDataList[state.recordDataList[state.pointer - 1]] = state.sortedIndexList[state.rightIndex][state.rightInnerIndex];
        recordData('right');
        while (state.tiedDataList[state.recordDataList[state.pointer - 1]] !== -1) {
          recordData('right');
        }
        break;
      }
      default: return;
    }

    var leftListLen = state.sortedIndexList[state.leftIndex].length;
    var rightListLen = state.sortedIndexList[state.rightIndex].length;

    if (state.leftInnerIndex < leftListLen && state.rightInnerIndex === rightListLen) {
      while (state.leftInnerIndex < leftListLen) {
        recordData('left');
      }
    } else if (state.leftInnerIndex === leftListLen && state.rightInnerIndex < rightListLen) {
      while (state.rightInnerIndex < rightListLen) {
        recordData('right');
      }
    }

    if (state.leftInnerIndex === leftListLen && state.rightInnerIndex === rightListLen) {
      for (var i = 0; i < leftListLen + rightListLen; i++) {
        state.sortedIndexList[state.parentIndexList[state.leftIndex]][i] = state.recordDataList[i];
      }
      state.sortedIndexList.pop();
      state.sortedIndexList.pop();
      state.leftIndex = state.leftIndex - 2;
      state.rightIndex = state.rightIndex - 2;
      state.leftInnerIndex = 0;
      state.rightInnerIndex = 0;

      state.sortedIndexList.forEach(function (val, idx) { state.recordDataList[idx] = 0; });
      state.pointer = 0;
    }

    if (state.leftIndex < 0) {
      state.timeTaken = state.timeTaken || new Date().getTime() - state.timestamp;
      progressBar('Battle No. ' + state.battleNo + ' - Completed!', 100);
      result();
    } else {
      state.battleNo++;
      display();
    }
  }

  function recordData(sortType) {
    if (sortType === 'left') {
      state.recordDataList[state.pointer] = state.sortedIndexList[state.leftIndex][state.leftInnerIndex];
      state.leftInnerIndex++;
    } else {
      state.recordDataList[state.pointer] = state.sortedIndexList[state.rightIndex][state.rightInnerIndex];
      state.rightInnerIndex++;
    }
    state.pointer++;
    state.sortedNo++;
  }

  function progressBar(indicator, percentage) {
    setHtml(dom.progressBattle, indicator);
    dom.progressFill.style.width = percentage + '%';
    setHtml(dom.progressText, percentage + '%');
  }

  function result(imageNum) {
    if (typeof imageNum === 'undefined') imageNum = 3;

    dom.finishedBtns().forEach(function (el) { el.style.display = 'block'; });
    dom.imgSelector.style.display = 'block';
    dom.timeTaken.style.display = 'block';

    dom.sortingBtns().forEach(function (el) { el.style.display = 'none'; });
    dom.sortTexts().forEach(function (el) { el.style.display = 'none'; });
    dom.sortCards().forEach(function (el) { el.style.display = 'none'; });
    dom.options.style.display = 'none';
    dom.info.style.display = 'none';

    var header = '<div class="result head"><div class="left">Order</div><div class="right">Name</div></div>';
    var timeStr = 'This sorter was completed on ' + new Date(state.timestamp + state.timeTaken).toString() +
      ' and took ' + msToReadableTime(state.timeTaken) +
      '. <a href="' + location.protocol + '//' + state.sorterURL + '">Do another sorter?</a>';

    var imgRes = function (char, num) {
      return '<div class="result image"><div class="left"><span>' + num + '</span></div>' +
        '<div class="right"><img src="' + char.img + '"><div><span title="' + char.name + '">' + char.name + '</span></div></div></div>';
    };
    var res = function (char, num) {
      return '<div class="result"><div class="left">' + num + '</div>' +
        '<div class="right"><span title="' + char.name + '">' + char.name + '</span></div></div>';
    };

    var rankNum = 1;
    var tiedRankNum = 1;
    var imageDisplay = imageNum;

    var finalSortedIndexes = state.sortedIndexList[0].slice(0);

    setHtml(dom.results, header);
    setHtml(dom.timeTaken, timeStr);

    state.finalCharacters = [];

    var podiumData = [];

    state.characterDataToSort.forEach(function (val, idx) {
      var characterIndex = finalSortedIndexes[idx];
      var character = state.characterDataToSort[characterIndex];

      if (imageDisplay-- > 0) {
        dom.results.insertAdjacentHTML('beforeend', imgRes(character, rankNum));
      } else {
        dom.results.insertAdjacentHTML('beforeend', res(character, rankNum));
      }
      state.finalCharacters.push({ rank: rankNum, name: character.name });

      if (idx < 3) {
        podiumData.push({ rank: rankNum, name: character.name, img: character.img });
      }

      if (idx < state.characterDataToSort.length - 1) {
        if (state.tiedDataList[characterIndex] === finalSortedIndexes[idx + 1]) {
          tiedRankNum++;
        } else {
          rankNum += tiedRankNum;
          tiedRankNum = 1;
        }
      }
    });

    renderPodium(podiumData);
  }

  function renderPodium(podiumData) {
    if (!dom.podium) return;
    dom.podium.textContent = '';

    var medals = ['gold', 'silver', 'bronze'];
    var labels = ['1st', '2nd', '3rd'];

    podiumData.forEach(function (item, idx) {
      if (idx >= 3) return;
      var medalClass = medals[idx] || '';
      var div = document.createElement('div');
      div.className = 'podium-item ' + medalClass;

      var rankDiv = document.createElement('div');
      rankDiv.className = 'podium-rank';
      rankDiv.textContent = labels[idx] || '#' + item.rank;
      div.appendChild(rankDiv);

      if (item.img) {
        var img = document.createElement('img');
        img.src = item.img;
        img.alt = item.name;
        div.appendChild(img);
      }

      var nameDiv = document.createElement('div');
      nameDiv.className = 'podium-name';
      nameDiv.textContent = item.name;
      div.appendChild(nameDiv);

      dom.podium.appendChild(div);
    });

    if (podiumData.length > 0) {
      dom.podium.classList.add('visible');
    }
  }

  function undo() {
    if (state.timeTaken) return;

    state.choices = state.battleNo === state.battleNoPrev ? state.choices : state.choices.slice(0, -1);

    state.sortedIndexList = state.sortedIndexListPrev.slice(0);
    state.recordDataList = state.recordDataListPrev.slice(0);
    state.parentIndexList = state.parentIndexListPrev.slice(0);
    state.tiedDataList = state.tiedDataListPrev.slice(0);

    state.leftIndex = state.leftIndexPrev;
    state.leftInnerIndex = state.leftInnerIndexPrev;
    state.rightIndex = state.rightIndexPrev;
    state.rightInnerIndex = state.rightInnerIndexPrev;
    state.battleNo = state.battleNoPrev;
    state.sortedNo = state.sortedNoPrev;
    state.pointer = state.pointerPrev;

    display();
  }

  function saveProgress(saveType) {
    var saveData = generateSavedata();

    localStorage.setItem(state.sorterURL + '_saveData', saveData);
    localStorage.setItem(state.sorterURL + '_saveType', saveType);

    if (saveType !== 'Autosave') {
      var saveURL = location.protocol + '//' + state.sorterURL + '?' + saveData;
      var inProgressText = 'You may click Load Progress after this to resume, or use this URL.';
      var finishedText = 'You may use this URL to share this result, or click Load Last Result to view it again.';

      window.prompt(saveType === 'Last Result' ? finishedText : inProgressText, saveURL);
    }
  }

  function loadProgress() {
    var saveData = localStorage.getItem(state.sorterURL + '_saveData');
    if (saveData) decodeQuery(saveData);
  }

  function clearProgress() {
    state.storedSaveType = '';

    localStorage.removeItem(state.sorterURL + '_saveData');
    localStorage.removeItem(state.sorterURL + '_saveType');

    document.querySelectorAll('.starting.start.button').forEach(function (el) {
      el.style['grid-row'] = 'span 6';
    });
    document.querySelectorAll('.starting.load.button').forEach(function (el) {
      el.style.display = 'none';
    });
  }

  function generateImage() {
    var timeFinished = state.timestamp + state.timeTaken;
    var tzoffset = (new Date()).getTimezoneOffset() * 60000;
    var filename = 'sort-' + (new Date(timeFinished - tzoffset)).toISOString().slice(0, -5).replace('T', '(') + ').png';

    html2canvas(dom.results).then(function (canvas) {
      var dataURL = canvas.toDataURL();
      var imgButton = dom.finImgBtn;
      var resetButton = document.createElement('a');

      imgButton.removeEventListener('click', generateImage);
      imgButton.textContent = '';

      var downloadLink = document.createElement('a');
      downloadLink.href = dataURL;
      downloadLink.download = filename;
      downloadLink.textContent = 'Download Image';
      imgButton.appendChild(downloadLink);
      imgButton.appendChild(document.createElement('br'));
      imgButton.appendChild(document.createElement('br'));

      resetButton.textContent = 'Reset';
      resetButton.addEventListener('click', function (event) {
        imgButton.addEventListener('click', generateImage);
        imgButton.textContent = 'Generate Image';
        event.stopPropagation();
      });
      imgButton.appendChild(resetButton);
    });
  }

  function generateTextList() {
    var lines = state.finalCharacters.map(function (char) {
      return char.rank + '. ' + char.name;
    });
    var oWindow = window.open('', '', 'height=640,width=480');
    var pre = oWindow.document.createElement('pre');
    pre.textContent = lines.join('\n');
    oWindow.document.body.appendChild(pre);
  }

  function generateSavedata() {
    var saveData = (state.timeError ? '|' : '') + state.timestamp + '|' + state.timeTaken + '|' + state.choices + '|' + state.optStr + state.suboptStr;
    return LZString.compressToEncodedURIComponent(saveData);
  }

  function setLatestDataset() {
    state.timestamp = 0;
    state.timeTaken = 0;
    state.choices = '';

    var keys = Object.keys(dataSet);
    var latestDateIndex = keys
      .map(function (date) { return new Date(date); })
      .reduce(function (latestIdx, currentDate, currentIndex, array) {
        return currentDate > array[latestIdx] ? currentIndex : latestIdx;
      }, 0);

    state.currentVersion = keys[latestDateIndex];
    state.characterData = dataSet[state.currentVersion].characterData;
    state.options = dataSet[state.currentVersion].options;

    populateOptions();
  }

  function populateOptions() {
    var optList = dom.options;

    var optInsert = function (name, id, tooltip, checked, disabled) {
      if (typeof checked === 'undefined') checked = true;
      if (typeof disabled === 'undefined') disabled = false;
      var div = document.createElement('div');
      var label = document.createElement('label');
      label.title = tooltip ? tooltip : name;
      var input = document.createElement('input');
      input.id = 'cb-' + id;
      input.type = 'checkbox';
      if (checked) input.checked = true;
      if (disabled) input.disabled = true;
      label.appendChild(input);
      label.appendChild(document.createTextNode(' ' + name));
      div.appendChild(label);
      return div;
    };

    var optInsertLarge = function (name, id, tooltip, checked) {
      if (typeof checked === 'undefined') checked = true;
      var div = document.createElement('div');
      div.className = 'large option';
      var label = document.createElement('label');
      label.title = tooltip ? tooltip : name;
      var input = document.createElement('input');
      input.id = 'cbgroup-' + id;
      input.type = 'checkbox';
      if (checked) input.checked = true;
      label.appendChild(input);
      label.appendChild(document.createTextNode(' ' + name));
      div.appendChild(label);
      return div;
    };

    optList.textContent = '';

    state.options.forEach(function (opt) {
      if ('sub' in opt) {
        optList.appendChild(optInsertLarge(opt.name, opt.key, opt.tooltip, opt.checked));
        opt.sub.forEach(function (subopt, subindex) {
          optList.appendChild(optInsert(subopt.name, opt.key + '-' + subindex, subopt.tooltip, subopt.checked, opt.checked === false));
        });
        optList.appendChild(document.createElement('hr'));

        var groupbox = document.getElementById('cbgroup-' + opt.key);
        groupbox.parentElement.addEventListener('click', function () {
          opt.sub.forEach(function (subopt, subindex) {
            document.getElementById('cb-' + opt.key + '-' + subindex).disabled = !groupbox.checked;
            if (groupbox.checked) {
              document.getElementById('cb-' + opt.key + '-' + subindex).checked = true;
            }
          });
        });
      } else {
        optList.appendChild(optInsert(opt.name, opt.key, opt.tooltip, opt.checked));
      }
    });
  }

  function decodeQuery(queryString) {
    if (typeof queryString === 'undefined') queryString = window.location.search.slice(1);
    var successfulLoad;

    try {
      var decoded = LZString.decompressFromEncodedURIComponent(queryString).split('|');
      if (!decoded[0]) {
        decoded.splice(0, 1);
        state.timeError = true;
      }

      state.timestamp = Number(decoded.splice(0, 1)[0]);
      state.timeTaken = Number(decoded.splice(0, 1)[0]);
      state.choices = decoded.splice(0, 1)[0];

      var optDecoded = decoded.splice(0, 1)[0];
      var suboptDecoded = decoded.slice(0);

      var seedDate = { str: state.timestamp, val: new Date(state.timestamp) };
      var dateMap = Object.keys(dataSet).map(function (date) {
        return { str: date, val: new Date(date) };
      });
      var beforeDateIndex = dateMap.reduce(function (prevIndex, currDate, currIndex) {
        return currDate.val < seedDate.val ? currIndex : prevIndex;
      }, -1);
      var afterDateIndex = dateMap.findIndex(function (date) { return date.val > seedDate.val; });

      if (beforeDateIndex === -1) {
        state.currentVersion = dateMap[afterDateIndex].str;
      } else if (afterDateIndex === -1) {
        state.currentVersion = dateMap[beforeDateIndex].str;
      } else {
        state.currentVersion = dateMap[state.timeError ? afterDateIndex : beforeDateIndex].str;
      }

      state.options = dataSet[state.currentVersion].options;
      state.characterData = dataSet[state.currentVersion].characterData;

      populateOptions();

      var suboptDecodedIndex = 0;
      state.options.forEach(function (opt, index) {
        if ('sub' in opt) {
          var optIsTrue = optDecoded[index] === '1';
          document.getElementById('cbgroup-' + opt.key).checked = optIsTrue;
          opt.sub.forEach(function (subopt, subindex) {
            var subIsTrue = optIsTrue ? suboptDecoded[suboptDecodedIndex][subindex] === '1' : true;
            document.getElementById('cb-' + opt.key + '-' + subindex).checked = subIsTrue;
            document.getElementById('cb-' + opt.key + '-' + subindex).disabled = optIsTrue;
          });
          suboptDecodedIndex = suboptDecodedIndex + (optIsTrue ? 1 : 0);
        } else {
          document.getElementById('cb-' + opt.key).checked = optDecoded[index] === '1';
        }
      });

      successfulLoad = true;
    } catch (err) {
      console.error('Error loading shareable link: ' + err);
      setLatestDataset();
    }

    if (successfulLoad) start();
  }

  function preloadImages() {
    var totalLength = state.characterDataToSort.length;
    var imagesLoaded = 0;

    var loadImage = function (src) {
      return new Promise(function (resolve, reject) {
        if (!src) { imagesLoaded++; resolve(src); return; }
        var img = new Image();
        img.onload = function () {
          progressBar('Loading Image ' + (++imagesLoaded), Math.floor(imagesLoaded * 100 / totalLength));
          resolve(src);
        };
        img.onerror = function () {
          imagesLoaded++;
          reject(new Error('Image failed to load: ' + src));
        };
        img.src = src;
      });
    };

    return Promise.all(state.characterDataToSort.map(function (char, idx) {
      var src = imageRoot + char.img;
      return loadImage(src).then(function (loadedSrc) {
        state.characterDataToSort[idx].img = loadedSrc;
      }).catch(function (err) {
        console.error(err);
        state.characterDataToSort[idx].img = src;
      });
    }));
  }

  function msToReadableTime(milliseconds) {
    var t = Math.floor(milliseconds / 1000);
    var years = Math.floor(t / 31536000);
    t = t - (years * 31536000);
    var months = Math.floor(t / 2592000);
    t = t - (months * 2592000);
    var days = Math.floor(t / 86400);
    t = t - (days * 86400);
    var hours = Math.floor(t / 3600);
    t = t - (hours * 3600);
    var minutes = Math.floor(t / 60);
    t = t - (minutes * 60);
    var content = [];
    if (years) content.push(years + ' year' + (years > 1 ? 's' : ''));
    if (months) content.push(months + ' month' + (months > 1 ? 's' : ''));
    if (days) content.push(days + ' day' + (days > 1 ? 's' : ''));
    if (hours) content.push(hours + ' hour' + (hours > 1 ? 's' : ''));
    if (minutes) content.push(minutes + ' minute' + (minutes > 1 ? 's' : ''));
    if (t) content.push(t + ' second' + (t > 1 ? 's' : ''));
    return content.slice(0, 3).join(', ');
  }

  window.onload = init;
})();
