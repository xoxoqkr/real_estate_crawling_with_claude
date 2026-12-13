// ssl제외 대상 url

var nonSslUriPattern = [];
nonSslUriPattern.push("menuNo=200125");	//지방공기업이란
nonSslUriPattern.push("menuNo=200126");	//지방공기업 현황
nonSslUriPattern.push("menuNo=200127");
nonSslUriPattern.push("menuNo=200145");
//nonSslUriPattern.push("menuNo=200205");
nonSslUriPattern.push("menuNo=200574");
nonSslUriPattern.push("menuNo=200636");
nonSslUriPattern.push("menuNo=200741");

//nonSslUriPattern.push("menuNo=200742");	 	//발주정보
//nonSslUriPattern.push("menuNo=200743");		//입찰정보
//nonSslUriPattern.push("menuNo=200744");		//개찰결과
//nonSslUriPattern.push("menuNo=200745");		//계약현황
nonSslUriPattern.push("menuNo=200180");		//수의계약내역공개(2012.1월부터)

//nonSslUriPattern.push("menuNo=600001");
//nonSslUriPattern.push("menuNo=600003");		//동작은지금
//nonSslUriPattern.push("menuNo=600004");		//한주간뉴스
//nonSslUriPattern.push("menuNo=600005");		//언론속동작
//nonSslUriPattern.push("menuNo=6000054");	//동작홍보영상
//nonSslUriPattern.push("menuNo=600006");		//함께하는 구의회

//nonSslUriPattern.push("menuNo=600008");		//동작 100배 즐기기
//nonSslUriPattern.push("menuNo=600009");		//복지와사람
//nonSslUriPattern.push("menuNo=600010");		//평생교육
//nonSslUriPattern.push("menuNo=600025");		//홍보마당

//nonSslUriPattern.push("menuNo=600021");		//명의의건강비법
//nonSslUriPattern.push("menuNo=600023");		//오늘의웰빙요리
//nonSslUriPattern.push("menuNo=600024");		//요가&마사지
//nonSslUriPattern.push("menuNo=600022");		//생활보건소

//nonSslUriPattern.push("/bos/");


var sslUriPattern = [];
sslUriPattern.push("menuNo=200706");
sslUriPattern.push("menuNo=200708");
sslUriPattern.push("menuNo=200927");
sslUriPattern.push("menuNo=201066");
sslUriPattern.push("menuNo=201067");
sslUriPattern.push("menuNo=200926");
sslUriPattern.push("menuNo=200735");
sslUriPattern.push("menuNo=200179");
sslUriPattern.push("menuNo=200221");

sslUriPattern.push("menuNo=200249");
sslUriPattern.push("menuNo=200735");
sslUriPattern.push("menuNo=200932");
sslUriPattern.push("menuNo=200934");
sslUriPattern.push("menuNo=200935");
sslUriPattern.push("menuNo=200936");
sslUriPattern.push("menuNo=200937");
sslUriPattern.push("menuNo=201088");
sslUriPattern.push("/progrm/reqst/reservation/forInsertConfirm");
sslUriPattern.push("/bbs/B0001234/forInsert.do");
sslUriPattern.push("/bbs/B0001265/forInsert.do");
sslUriPattern.push("/bbs/B0000690/forInsert.do");
sslUriPattern.push("/bbs/B0000241/forInsert.do");
sslUriPattern.push("/bbs/B0000241/forInsert.do");
sslUriPattern.push("/progrm/instrctrInfo/forInsert.do");
sslUriPattern.push("/application/APPMST060/forInsert.do");
sslUriPattern.push("/application/APPMST065/forInsert.do");
sslUriPattern.push("/application/APPMST083/forInsert.do");
sslUriPattern.push("/application/APPMST099/forInsert.do");
sslUriPattern.push("/application/APPMST048/forInsert.do");
sslUriPattern.push("/application/APPMST114/forInsert.do");

sslUriPattern.push("/myPage/");
sslUriPattern.push("/bos/");

var httpURL = window.location.hostname+window.location.pathname;
var chkurl = location.href;

if (location.protocol == "https:") {
	var nonSslFlag = false;
	for (var i=0; nonSslUriPattern.length > i; i++) {
		if (chkurl.indexOf(nonSslUriPattern[i]) > -1 ) {
			nonSslFlag = true;
			break;
		}
	}
	if (nonSslFlag) {
		//window.location.href=location.href.replace("https","https");
	}
} else if(location.protocol == "http:") {
	var sslFlag = false;
	for (var i=0; sslUriPattern.length > i; i++) {
		if (chkurl.indexOf(sslUriPattern[i]) > -1 ) {
			sslFlag = true;
			break;
		}
	}
	if (sslFlag) window.location.href=location.href.replace("http","https");
}

