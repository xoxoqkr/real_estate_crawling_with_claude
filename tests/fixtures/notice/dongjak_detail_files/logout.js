function AutoLogout(userNm) {
	Lpad = function(str, len) {
		str = str + "";
		while (str.length < len) {
			str = "0" + str;
		}

		console.log('function str : ' + str)
		return str;
	}


	var settingInterval;
	var setTime = 0;
	var cnt = 0;

	//console.log('logout 테스트 30분')
	console.log('AutoLogout 실행')
	if(userNm != null && userNm != "") {
		settingInterval = setInterval(timerIncrement, 60000);//60000);//60000);//5000);//60000); // 1 minute
	} else {
		console.log('not login')
	}

	function timerIncrement() {
		setTime = setTime + 1;
		console.log('setTime : '+setTime);

		if (setTime > 29 && cnt == 0) {

			if(userNm != null && userNm != "") {
				//console.log('로그아웃')
				alert("장시간 미사용으로 자동 로그아웃 처리되었습니다.");
				window.location.href = "/portal/member/user/logout.do?";
				cnt++;
			}
		}
	}

	initTimer=function() {
		setTime = 0;
	}


	/*
	 * 기존 로그아웃 코드
	 * var cnt = 0; /// 사용자로부터 마우스 또는 키보드 이벤트가 없을경우의 자동로그아웃까지의 대기시간, 분단위 var
	 * iMinute = 60;
	 *
	 * //자동로그아웃 처리 몇초전에 경고를 보여줄지 설정하는 부분, 초단위 var noticeSecond = 30;
	 *
	 * var iSecond = iMinute * 60 ; var timerchecker = null;
	 * initTimer=function() {
	 *
	 * /// //사용자부터 마우스 또는 키보드 이벤트가 발생했을경우 자동로그아웃까지의 대기시간을 다시 초기화
	 * if(window.event) { iSecond = iMinute * 60 ; clearTimeout(timerchecker);
	 * //coverFilmMain.style.visibility='hidden'; //// 입력방지 레이어 해제
	 * //timer.style.visibility='hidden'; /// 자동로그아웃 경고레이어 해제 } rMinute =
	 * parseInt(iSecond / 60); rSecond = iSecond % 60;
	 *
	 * if(iSecond > 0) { /////지정한 시간동안 마우스, 키보드 이벤트가 발생되지 않았을 경우
	 * //console.log('iSecond : '+iSecond) //console.log('cnt : '+cnt)
	 * //console.log('noticeSecond : '+noticeSecond) //console.log('second :
	 * '+iSecond) console.log('iSecond : '+iSecond) console.log('cnt : '+cnt)
	 * if(iSecond < noticeSecond) { //console.log('timerchecker 클리어 전 :
	 * '+timerchecker) clearTimeout(timerchecker); //console.log('timerchecker
	 * 클리어 후 : '+timerchecker) //console.log('userNm : '+userNm) if(userNm !=
	 * null && userNm != ""){ if(cnt==0) { cnt++; alert("장시간 미사용으로 자동 로그아웃
	 * 처리되었습니다."); window.location.href = "/portal/member/user/logout.do?"; //
	 * 로그아웃 처리 페이지 } } //coverFilmMain.style.visibility='visible'; /// 입력방지 레이어
	 * 활성 //timer.style.visibility='visible'; /// 자동로그아웃 경고레이어 활성 ///자동로그아웃
	 * 경고레이어에 경고문+남은 시간 보여주는 부분 //timer.innerHTML = // "<font family=tahoma
	 * style='font-size:70;'>AUTO LOG OUT</font>"+ // "</h1> <font color=red>" +
	 * Lpad(rMinute, 2)+":"+Lpad(rSecond, 2) ; } else { iSecond--; timerchecker =
	 * setTimeout("initTimer()", 1000); // 1초 간격으로 체크
	 *  } }
	 *  }
	 *
	 */
}
