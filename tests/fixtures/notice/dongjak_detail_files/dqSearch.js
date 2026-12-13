/*메인검색*/
function mainGoSearch(){
	var cookieNm = "dongjakSearch";
	var search = $("#mainSearchQuery").val();
	setSearchCookie(search, cookieNm);
	$("#mainSearchForm").submit();
}

/*중간검색*/
function midGoSearch(){

	var cookieNm = "dongjakSearch";
	var search = $("#midSearchQuery").val();
	var search2 = $(".midSearchQuery").val();

	if( search == null || search == ""){
		$("#midSearchQuery").val(search2);
	}

	setSearchCookie(search, cookieNm);
	$("#midSearchForm").submit();
}

/*상세검색*/
function detailGoSearch(){
	if($("#searchStartDate").val() != "" && $("#searchEndDate").val() != ""){

		var start = $("#searchStartDate").val().replace(/-/gi, "");
		var end = $("#searchEndDate").val().replace(/-/gi, "");

		if(start.length==8 && end.length==8){
			$("#searchStartDate").val(start);
			$("#searchEndDate").val(end);
		}else{
			alert("날짜형식이 올바르지 않습니다");
			return;
		}
	}

	if($("#searchStartDate").val() == "" && $("#searchEndDate").val() != ""){
		alert("날짜형식이 올바르지 않습니다");
		return;
	}

	if($("#searchStartDate").val() != "" && $("#searchEndDate").val() == ""){
		alert("날짜형식이 올바르지 않습니다");
		return;
	}

	var search = $("#midSearchQuery").val();
	$("#detailSearchQuery").val(search);
	$("#detailSearch").val('on');
	$("#detailSearchForm").submit();
}

/*메뉴검색*/
function goMenu(menu){
	$("#paramSearchMenu").val(menu);
	$("#paramSearchForm").submit();
}

/* 인기/최근 검색어 검색*/
function goDirectSearch(query){
	var cookieNm = "dongjakSearch";
	$("#midSearchQuery").val(query);
	setSearchCookie(query, cookieNm);
	$("#midSearchForm").submit();
}

/*페이지네비*/
function movePage(num){
	$("#paramPageNum").val(num);
	$("#paramSearchForm").submit();
}


/**
 * 검색 기간 셋팅
 */
function setPeriod(type){
	var now = new Date();
    var nowDate = now.getFullYear();
	var setDate = "";
	var frm = document.detailSearchForm;

	if((now.getMonth() + 1) > 9){
		nowDate += "-" + (now.getMonth() + 1);
	}else{
		nowDate += "-0" + (now.getMonth() + 1);
	}
	if((now.getDate()) > 9){
		nowDate += "-" + now.getDate();
	}else{
		nowDate += "-0" + now.getDate();
	}
	var selectDate = nowDate.split("-");

	if(type == "total"){
		frm.searchStartDate.value = "";
		frm.searchEndDate.value = "";
	}else if(type == "week"){
		now.setDate(now.getDate()-7);
		setDate = now.getFullYear();
		if((now.getMonth() + 1) > 9){
			setDate += "-" + (now.getMonth() + 1);
		}else{
			setDate += "-0" + (now.getMonth() + 1);
		}
		if((now.getDate()) > 9){
			setDate += "-" + now.getDate();
		}else{
			setDate += "-0" + now.getDate();
		}
		frm.searchStartDate.value = setDate;
		frm.searchEndDate.value = nowDate;
	}else if(type == "month"){
		now.setMonth(now.getMonth()-1);
		setDate = now.getFullYear();
		if((now.getMonth() + 1) > 9){
			setDate += "-" + (now.getMonth() + 1);
		}else{
			setDate += "-0" + (now.getMonth() + 1);
		}
		if((now.getDate()) > 9){
			setDate += "-" + now.getDate();
		}else{
			setDate += "-0" + now.getDate();
		}
		frm.searchStartDate.value = setDate;
		frm.searchEndDate.value = nowDate;
	}else if(type == "year"){
		now.setFullYear(now.getFullYear()-1);
		setDate = now.getFullYear();
		if((now.getMonth() + 1) > 9){
			setDate += "-" + (now.getMonth() + 1);
		}else{
			setDate += "-0" + (now.getMonth() + 1);
		}
		if((now.getDate()) > 9){
			setDate += "-" + now.getDate();
		}else{
			setDate += "-0" + now.getDate();
		}
		frm.searchStartDate.value = setDate;
		frm.searchEndDate.value = nowDate;
	}else if(type == "choice"){
		frm.searchStartDate.value = "";
		frm.searchEndDate.value = "";
	}
}

/**
 * 검색 범위 셋팅
 */
function setArea(type){
	var frm = document.detailSearchForm;
	var checkCount = 0;
	if(type == "total"){
		if(document.getElementById("field1").checked==true){
			for(var i = 0; i < frm.elements.length; i++) {
			  if (frm.elements[i].type =="checkbox" && frm.elements[i].name =="searchArea") {

				frm.elements[i].checked=true;
			  }
			}
		}else{
			for(var i = 0; i < frm.elements.length; i++) {
			  if (frm.elements[i].type =="checkbox" && frm.elements[i].name =="searchArea") {
				frm.elements[i].checked=false;
			  }
			}
		}
	}else{
		document.getElementById("field1").checked=false;
		for(var i = 0; i < frm.elements.length; i++) {
		  if (frm.elements[i].type =="checkbox" && frm.elements[i].name =="searchArea" && frm.elements[i].checked == true) {
			checkCount++;
		  }
		}

		var num = 3;
		if(checkCount == num){
			document.getElementById("field1").checked=true;
		}
	}
}

/**
 * 내가 찾은 검색어 쿠키 셋팅
 */
function setSearchCookie(searchQuery, c_name){
	var cookieValue = searchQuery ;
	var i,x,y,ARRcookies=document.cookie.split(";");

	for (i=0;i<ARRcookies.length;i++)
	  {
	  x=ARRcookies[i].substr(0,ARRcookies[i].indexOf("="));
	  y=ARRcookies[i].substr(ARRcookies[i].indexOf("=")+1);
	  x=x.replace(/^\s+|\s+$/g,"");

	  if (x==c_name)
	  {
	    var tempValue = unescape(y);
		if(tempValue != ""){
			var tempArr = tempValue.split(":&");

			for(var j=0; j<tempArr.length; j++){
				if(tempArr[j] == searchQuery){
					tempValue = tempValue.replace(":&"+searchQuery + ":&", ":&");
					if(tempValue == searchQuery){
						tempValue = "";
					}
					if(tempValue.indexOf(searchQuery + ":&") == 0){
						tempValue = tempValue.substr(searchQuery.length+2, tempValue.length);
					}

					if( (tempValue.length - tempValue.lastIndexOf(":&"+searchQuery) ) == (searchQuery.length+2) ){

						tempValue = tempValue.substr(0, tempValue.lastIndexOf(":&"+searchQuery) );
					}

				 }
			}
			cookieValue = cookieValue+ ":&" + tempValue;
		}
	  }
	}
	setCookie(c_name, cookieValue,"1");
}

/**
 * 내가 찾은 검색어 쿠키 생성/삭제
 */
function setCookie(c_name,value,exdays)
{
	var type = true;
	if(exdays < 0) {
		var str = "모두 삭제하시겠습니까?";
		type = confirm(str);
	}

	if(type == true){
		var exdate=new Date();
		exdate.setDate(exdate.getDate() + exdays);
		var c_value=escape((value)) + "; path=/; " +((exdays==null) ? "" : "; expires="+exdate.toUTCString());

		document.cookie=c_name + "=" + c_value;
		if(exdays < 0) {
			$(".right_recent").hide();
		}
	}
}

/**
 * 내가 찾은 검색어 쿠키 확인
 */
function getCookie(cName) {
	cName = cName + '=';
    var cookieData = document.cookie;
    var start = cookieData.indexOf(cName);
    var cValue = '';
    if(start != -1){
         start += cName.length;
         var end = cookieData.indexOf(';', start);
        if(end == -1)end = cookieData.length;
         cValue = cookieData.substring(start, end);
    }
    return unescape(cValue);
}

/**
 * 내가 찾은 검색어 쿠키 개별 삭제
 */
function goDeleteCookie(num, c_name){
	var delkeyword = "";
	var cookieValue = "" ;
	var i,x,y,ARRcookies=document.cookie.split(";");

	for (i=0;i<ARRcookies.length;i++)
	  {
	  x=ARRcookies[i].substr(0,ARRcookies[i].indexOf("="));
	  y=ARRcookies[i].substr(ARRcookies[i].indexOf("=")+1);
	  x=x.replace(/^\s+|\s+$/g,"");

	  if (x==c_name)
	  {
	    var tempValue = unescape(y);
		if(tempValue != ""){
			var tempArr = tempValue.split(":&");
			var tempVal = "";

			for(var j=0; j<tempArr.length; j++){
				if(j != num){
					tempVal = tempArr[j];
					if(cookieValue !=""){
						cookieValue = cookieValue+ ":&" + tempVal;
					}else{
						cookieValue = tempVal;
					}
				}else{
					delkeyword = tempArr[j];
				}
			}
		}
	  }
	}

	var type = true;
	var str = "'"+delkeyword+"' 검색어를 삭제하시겠습니까?";
	type = confirm(str);
	if(type ==true){
		setCookie(c_name, cookieValue,"1");
		displayCookie(c_name);
	}
}

/**
 * 내가 찾은 검색어 노출
 */
function displayCookie(c_name){

	var cookieData = getCookie(c_name);
	var cookieDiv = document.getElementById("searchList sidebox");
	var cookieArr = cookieData.split(":&");
	var cookieKey = "";
	var text = "";
	var tempCount = cookieArr.length;
	if(tempCount > 5){ tempCount = 5;}
	if(cookieData == "") { tempCount = 0;}

	var cookieNm = "dongjakSearch";

		if(tempCount > 0){
			text +="<h2>내가 찾은 검색어</h2>";
			text +="	<ol class=\"sideinBox\">";
			for(var i=0; i <tempCount; i++ ){
				cookieKey = cookieArr[i].replace(/"/g, "&#34;").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
				if(cookieArr[i] != ''){
			text +="		<li class=\"num"+ (i+1) +"\">";
			text +="			<a href=\"javascript:goDirectSearch('"+cookieKey+"');\" class=\"link\" title=\""+cookieKey+"\" >"+cookieArr[i]+"</a>";
			text +="			<a href=\"javascript:goDeleteCookie('"+ i +"','"+ c_name +"');\" class=\"icoDel\" title=\"내가 찾은 검색어 '"+cookieKey+"'(을)를 삭제합니다.\"><span class=\"hidden\">검색어 제거</span></a>";
			text +="		</li>";
				}
			}
			text +="	</ol>";
		}

	cookieDiv.innerHTML = text;

}
