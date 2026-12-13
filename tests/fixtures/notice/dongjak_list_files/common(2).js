

// mobileCheck
var UserAgent = navigator.userAgent;
var isM = UserAgent.match(/iPhone|iPod|Android|Windows CE|BlackBerry|Symbian|Windows Phone|webOS|Opera Mini|Opera Mobi|POLARIS|IEMobile|lgtelecom|nokia|SonyEricsson/i) != null || UserAgent.match(/LG|SAMSUNG|Samsung/) != null;
if (isM) {
	$(".sdate, .brthdy, .edate, .date").attr("type", "date");
	var bestInfoboxClone = $(".bestInfoboxSet").clone();
	$("#container>.tabs").appendTo(bestInfoboxClone);
}


// gnb
var menuover=false; //메뉴가 활성화 되고있는지 파악
var clearenter
//공통 이미지 변경
function imgOn(item){
		var image = item.children("img");
		var imgsrc = $(image).attr("src");
		var on;
	if ($(image).length){
		var on = imgsrc.replace(/_off.gif/,"_on.gif");
		$(image).attr("src",on);
	}
		$(image).attr("src",on);
}
function imgOff(item){
		//var image = item.children("img");
		var image = item.find("img");
		for(var i=0;i<image.length;i++){
				var imgsrc = $(image[i]).attr("src");
				var off = imgsrc.replace(/_on.gif/,"_off.gif");
				$(image[i]).attr("src",off);
		}
}

//달력 컨트롤 활성
function showCalendar(ele){
		var ele = document.getElementById(ele);
		$('.calendarSLayer').hide();
		if(ele.style.display != 'block'){
				ele.style.display ="block";
				ele.style.zIndex = "100";
		}else{
				ele.style.display ="none";
				ele.style.zIndex = "0";
		}
		return false;
}
function fnSetDynamicCalendar() {
		$('.sdate,.edate,.oneDate').each(function(i) {
				if ($(this).attr("data-dateControl")==undefined) {
						$(this).attr("data-dateControl",true);
						var delim = $(this).attr("delim");
						if (delim == undefined) {
								delim = "";
						}
						var sText;
						switch ($(this)[0].className){
								case "sdate":
									sText = "시작";break;
								case "edate":
									sText = "종료";break;
								case "oneDate":
									sText = "";break;
								default:
									sText = "";
						}
						var sobjId = $(this).attr("id");
						if (!sobjId) {
								$(this).attr("id",$(this).attr("name"));
								sobjId = $(this).attr("name");
						}
						var innerhtml="<div class=\"calendarzone\"><input type=\"button\"  value=\""+sText+"날짜 달력에서 선택\" onclick=\"return showCalendar('"+sobjId+"-lry');\"/><div id=\""+sobjId+"-lry\" class=\"calendarSLayer\"><iframe id=\""+sobjId+"-ifrm\" name=\""+sobjId+"-ifrm\" class=\"calendar-frame\" src=\"/static/view/layerCalendar.jsp?delim="+delim+"\" title=\""+sText+" 날짜입력 프레임\" frameborder=\"0\" scrolling=\"no\"><\/iframe></div></div>";
						$(this).after( innerhtml );
						if(($("#content").width()/2) < $(this).position().left){    //중간에서 오른쪽에 있을 경우
								$(this).next().find(".calendarSLayer").css("right", "0");
						}else{
								$(this).next().find(".calendarSLayer").css("left", "0");
						}
				}
		 });
}
$(function() {
	fnSetDynamicCalendar();//초기 달력 세팅
});








$(function() {
	var d_time = 50 // 마우스 아웃시 돌아가는 시간
	var nowpage = $("#gnb a")

	//서브 통합검색 검색어
	$('.lnb .input_txt').one('focus',function(){
		$(this).attr('value','')
	})

	// 탭메뉴 4뎁스
	$('.tab_depth4:not(.smallBus) li:nth-child(4n)').addClass('end')
	$('.tab_depth4 li:last').addClass('end')

	//ttogle
	var toggle  = $('.toggle')
	toggle.find('dd').hide()
	toggle.find('dd:first').show()
	toggle.find('dt').bind('click ' , function()    {
		toggle.find('dd').hide()
		toggle.find('a').removeClass('on')
		$(this).next().toggle()
		$(this).find('a').addClass('on')
		return false;
	})

	//전체메뉴 on off
	$('.tmenu').bind('click ' , function()    {
		$('.t_gnb').css('visibility','visible')
		$('select:not(.total_sh_select)').css('visibility','hidden')
		$('.t_gnb_bg').show()
		return false;
	})
	$('.tmenu_close').bind('click ' , function()    {
		$('.t_gnb').css('visibility','hidden')
		$('select').css('visibility','visible')
		$('.t_gnb_bg').hide()
		return false;
	})


	var lnbBtn = $('.lnb_menu') // lnb menu controll
	lnbBtn.find('ul').addClass("off");
	lnbBtn.each(function(){ //레프트 메뉴
		//add mouseOver
		$(this).find('a').bind('click ' , function()    {
			if ($(this).parent().has('ul').length)
			{
				//imgOff($(lnbBtn))
				//imgOn($(this))
				$(this).parent().addClass("on").siblings().removeClass("on");
				$('.lnb_menu > li > a').attr("title","메뉴열기");
				$(this).attr("title","메뉴펼쳐짐");
				menuover=true;
				return false;
			}
		});
				//add mouseOut
				$(this).find('a').bind('mouseout blur' , function()    {
				});
	});




	//gnb 시작
	var bgIndex;
	var gnb_link_depth1=$(".gnb>ul>li");				// 1depth
	var gnb_link_depth2=$(".gnb>ul>li>ul>li");			// 2depth
	var gnb_link_depth3=$(".gnb>ul>li>ul>li>ul>li");	// 3depth
	var gnbBg = $(".bg_gnb");
	var current_menu, current_menu2, current_menu3;
	var chk_depth = $('.gnb > ul > li:nth(3)').attr('class');
	var ulH;
	if (chk_depth == 'on'){
		$('.gnb').addClass('gnb_subon2')
	}

	for (var i = 0; i < gnb_link_depth1.length ; i++ ){
		if (0<$(gnb_link_depth1[i]).hasClass('on').length){
			current_menu = i;
		}
	}
	if (current_menu==3){
		gnbBg.addClass('bg_gnb2');
	}else{
		gnbBg.removeClass('bg_gnb2');
	}

	//slideDown 되는 부분 시작
	$(".gnbCon").bind('mouseleave', function(event){ //navi에 마우스 들어갈 경우
		event.preventDefault();
		menuover=false;
		menuclear();
	});
	$("#mainSearchTerm, .totalMenuOpen").bind("focusin", function(){
		menuover=false;
		menuclear();
	})

	function gnbOpen(height){
		menuover=true;
		gnbBg.stop().animate({'height':height+'px'},100);
	}
	function menuclear(){
		if(!menuover){
			gnb_link_depth1.removeClass("on"); //지워야할 클래스위치
			gnb_link_depth2.removeClass("on"); //지워야할 클래스위치
			gnb_link_depth3.removeClass("on"); //지워야할 클래스위치
			if (current_menu==0 || current_menu==1 || current_menu==2 || current_menu==3){
				$('.gnb').addClass('gnb_subon2').removeClass('gnb_subon')
			}else{
				$('.gnb').addClass('gnb_subon').removeClass('gnb_subon2')
			}
			$(gnb_link_depth1[current_menu]).addClass('on');
			$(".gnb .d1info").animate({'height':'0'},700);
			gnbBg.delay(20).animate({'height':'0'},700);
		}
	}
	gnb_link_depth1.each(function(){
		$(this).bind('mouseenter keyup' , function(event)    {
			event.preventDefault();
			$(".totalMenu").hide();
			$(".bg_totalmenu").hide();
			clearTimeout(clearenter)
			menuover=true;
			$(this).addClass("on").siblings().removeClass("on");
			bgIndex = $(this).index();
			if (bgIndex==3){
				gnbBg.addClass('bg_gnb2');
				ulH = $(this).find("ul").height()+35;
			}else{
				gnbBg.removeClass('bg_gnb2');
				ulH = $(this).find("ul").height()+5;
			}
			gnbOpen(ulH);
		});
	});
	gnbBg.bind('mouseenter', function() {
		clearTimeout(clearenter);
		menuover = true;
	});

	/*  2021/7/27   검사항목 8-1   키보드 사용 보장  */
	$(".gnb a").focusout(function(){
		if (window.innerWidth > 1024){
			setTimeout(function(){
				if($('.gnb a:focus').length < 1){
					menuover=false;
					menuclear();
				}
			},100);
		}
	});
	//  2021/7/27



	/*gnb_link_depth2.each(function(){
		$(this).bind('mouseover keyup' , function()    {
			clearTimeout(clearenter)
			$(this).addClass("on").siblings().removeClass("on");
			menuover=true;
		});
	});

	gnb_link_depth3.each(function(){
		$(this).bind('mouseover keyup' , function()    {
			clearTimeout(clearenter)
			$(this).addClass("on").siblings().removeClass("on");
			menuover=true;
		});
	});*/

	// 전체메뉴
	$(".totalMenuOpen").on("click", function(){
		$(".bg_totalmenu").height($(".totalMenu").height()+40);
		$(".totalMenu").slideToggle();
		$(".bg_totalmenu").slideToggle();
		menuover=false;
		menuclear();
	})
	$(".totalMenuClose").on("click", function(){
		$(".totalMenu").slideToggle();
		$(".bg_totalmenu").slideToggle();
		$(".totalMenuOpen").focus();
	})

	var contentH = $("#container").height();
	$(".lnb").height(contentH);
	//tabSize
	var tabsList = $(".tabs li")
	var tabsW = Math.floor(100 / tabsList.size());
	//if(tabsList.length > 8)	tabsList.css('width', "20%");

	$(tabsList).find("a").bind("click", function(){
		$(tabsList).removeClass("on");
		$(this).parent().addClass("on");

		var n = $(this).parent().index();
		$(".tabCon").removeClass("on");
		$(".tabCon").eq(n).addClass("on");
	})


	//tab ON OFF  - 최근게시물
	var tablist = $(".con_new ul")
	var tabtitlist = $(".con_new h2 a")
	function tabreset(){
			imgOff(tabtitlist)
	}

	$(tabtitlist).each(function(){
		$(this).bind('mouseover keyup' , function()    {
			tabreset()
			imgOn($(this))
			$(this).parent().siblings().removeClass("on")
			$(this).parent().next().addClass("on")
		})
	})


	/*$('.visual01_play').bind('focus', function(){
		$('.bg_gnb').stop().delay(d_time).animate({'height':'0'},700);
		menuover=false;
		clearenter = setTimeout(menuclear,d_time);
	});*/


	//roll over

	 var nowpage = $(".gnb a")
	//$(nowpage[0]).trigger("mouseover"); // 현재메뉴 활성화 페이지에 추가

	$(".relativeCts .open, .relativeCts").bind('mouseover keyup', function(){
		$(".relativeCts").addClass('on');
	})
	$(".relativeCts").bind('mouseleave blur' , function(e){
		$(".relativeCts").removeClass('on');
	});

	$(".relativeCts .open").bind('keydown', function(e){
		if(e.shiftKey && e.keyCode == 9){
			$(".relativeCts").removeClass('on');
	}
	})
	$(".relativeCts ul:last-child li:last-child a").bind('keydown' , function(e){
		if(e.keyCode == 9){
			$(".relativeCts").removeClass('on');
		}
	})
	/* 20200814 */
	var aLen = $(".relativeCts > div a").length;
	//console.log($(".relativeCts > div a")[aLen - 1]);
	$($(".relativeCts > div a")[aLen - 1]).on("blur", function(){
		$(".relativeCts").removeClass("on");
	});
	/* //20200814 */
})



function siteGoCheck( fm ){
	if (!fm.link.value)
	{
		alert("선택된 사이트가 없습니다.");
		return false;
	}
	else{

		fm.action = fm.link.value;
		fm.submit();
		return false;
	}
}

function copy_url(target_url) {
		window.clipboardData.setData('Text', target_url);
		alert("클립보드에 복사되었습니다. 붙혀넣기로 사용하실 수 있습니다.");
		return;
	}

$(function(){
	function popup_new(link_url,name,w,h,scroll,resize){
			window.open(link_url,name,"width="+ w +", height="  + h + ",resizable="+ resize+",scrollbars="+ scroll);
	}

	//다국어 사이트
	$(".lang_m").bind('click',function(){
		$(".lang").show();
		return false;
	});
	$(".lang").bind('mouseleave blur',function(){
		$(".lang").hide();
		return false;
	});
	$(".logo a, .g_sitemap").bind('focus', function(){
		$(".lang").hide();
		return false;
	});


	// global dong DropDown
	// 주메뉴 클릭
	var mobileGb = $('.mobileGnbArea>ul>li>a') // lnb menu controll
	mobileGb.each(function(){ //레프트 메뉴
		$(this).bind('click' , function()    {
			$(this).parent().toggleClass("on").siblings().removeClass("on");
			$(this).parent().siblings().removeClass("active");
			$('.mobileGnbArea > li > a').attr("title","메뉴열기");
			$(this).attr("title","메뉴펼쳐짐");
			menuover=true;
			return false;
		});
	});
	$(".globalLinkOpener").bind("click", function(){
		$(".globalLink").toggleClass("on");
		$(".globalLinkCloser").focus();
	})
	$(".globalLinkCloser").bind("click", function(){
		$(".globalLink").toggleClass("on");
		$(".globalLinkOpener").focus();
	})
	$(".gnbOpener").bind("click", function(){
		$(".mobileGnb").addClass("on");
		$(".global_warp").css("z-index", "20");
	})
	$(".mobileGnbCloser").bind("click", function(){
		$(".mobileGnb").removeClass("on")
		$(".global_warp").css("z-index", "200");
	})

	if (isM) {
		$(".globalLink>ul>li>a").bind("click", function(){
			$(this).parent().toggleClass("open");
		});
	}else{
		$(".globalLink>ul>li>a").bind("mouseenter keyup", function(){
			$(".globalLink>ul>li").removeClass("open");
			$(".globalLink>ul>li.siteLink5").removeClass("open");
			$(this).parent().addClass("open");
		});
		$(".globalLink>ul>li>ul").bind("mouseleave blur", function(){
			$(this).parent().removeClass("open");
		});
	}

	$(".globalLink").bind("mouseleave blur", function(){
		$(".globalLink>ul>li").removeClass("open");
	});
	$(".link li:first-child a").bind("focusin", function(){
		$(".globalLink>ul>li").removeClass("open");
	});
	$(".deptDong").bind("mouseleave blur", function(){
		$(".deptDong").parent().removeClass("open");
	});
	$(".keyListOpener").bind("click", function(){
		$(".dqAuto").toggleClass("on");
	});



		//footerTotalMenu
		var tabTotals = $(".footLink h2 a");
		var link = $('.footLink');
		var tabTotalClose = true;
		$(tabTotals).each(function(){
			//mouseover
			$(this).bind('click' , function(){
				if(!$(this).parent().hasClass("on")){
					$(this).parent().siblings().removeClass("on")
					$(this).parent().addClass("on");
					$(this).parent().next().addClass("on");

					var a = $(link).find('h2 a').index($(this)) + 1;
					link.removeClass("footTot_1 footTot_2 footTot_3")
					link.addClass("footTot_"+a);
					tabTotalClose = false;
				}
				return false;
			});
		});

		var fttabTotal = $(".footLink ul li a");
		fttabTotal.each(function(){
			$(this).bind('click ' , function(){
				if ($(this).parent().has('ul').length)
				{
					$(this).parent().addClass("on").siblings().removeClass("on");
					menuover=true;
					return false;
				}
			});
		});
		$(".footLinkOpener").bind('click', function(){
				$(".footLinkCon").slideToggle();
				$(this).toggleClass("on");
		});


	var headerSetH = $(".headerSet").height();
	$('a[href*="#"]:not([href="#"], .skip a, .nav-tabs a)').click(function() {
		if (location.pathname.replace(/^\//, '') == this.pathname.replace(/^\//, '') && location.hostname == this.hostname) {
			var target = $(this.hash);
			target = target.length ? target : $('[name=' + this.hash.slice(1) + ']');
			if (target.length) {
				$('html, body').animate({
					scrollTop: target.offset().top - headerSetH
				}, 850);
				return false;
			}
		}
	});

	$('.navtab a').click(function (e) {
		e.preventDefault()
		$(this).tab('show');
		return false;
	})


	$('#content *').each(function(index, el) {
		$(this).on('focus', function(event) {
			// event.preventDefault();
			scrolltopPosition = $(window).scrollTop() + 200 //200
			thisPosition = $(this).offset().top;
			if (scrolltopPosition > thisPosition) {
				var y = thisPosition-200;
				window.scrollTo(0, y);
			};
		});
	});

	var sTop;
	var mHts = $("#main").height();
	var footLinkH = $("#container").height()-600;
	function goToScroll() {
			sTop = $(window).scrollTop();
			if(sTop > 200){
				$("#header").addClass("onFixed");
			}else{
				$("#header").removeClass("onFixed");
			}

			if(sTop < footLinkH){
					$(".footLink").removeClass("active");
					$(".footLinkCon").hide()
			}else{
					$(".footLink").addClass("active");
					$(".footLinkCon").show()
			}
	}

	$(window).on("scroll", function() {
			goToScroll();
	});
	goToScroll();



	function throttle(method, scope) {
		clearTimeout(method.tId);
		method.tId= setTimeout(function(){
				method.call(scope);
		}, 50);
	}
	function resizeDiv(event){
		//모바일 경우
		if(window.innerWidth < 768){
		} else if(window.innerWidth < 1024){

		} else if(window.innerWidth < 1200){

		}
		if($(".mobileGnb").hasClass("on") && window.innerWidth >= 768){

			$(".sdate").attr("type", "text");
			$(".edate").attr("type", "text");
			$(".mobileGnb").removeClass("on");
		}
	}

	throttle(resizeDiv);  //초기실행
		window.onresize = function(){
		throttle(resizeDiv);
	}

	//  bannerZone
	$('.bannerZone .area').slick({
		accessibility : true,	 // 키보드 이벤트 활성화
		slidesToShow: 4,
		slidesToScroll: 1,
		adaptiveHeight : true, // 이미지 높이값에 맞추기
		dots : false,			//페이징 추가
		speed : 500,		// 이동 속도
		prevArrow  : '.b-left',	//이전 버튼
		nextArrow : '.b-right',	//다음 버튼
		//dotsClass : 'visualPaging', //페이징 클래스
			customPaging: function(slider, i) {
					return $('<button type="button" data-role="none" role="button" tabindex="0"><span class="hidden">'+ i + 1 + '번째 슬라이드 보기</span></button>');
			},
		onAfterChange: function() {
			$('bannerZone .slick-active > .anis').toggleClass('animated bounce');
		},
		autoplaySpeed : 6000,
		autoplay	:true,
		pauseOnHover : true,
		pauseOnDotsHover : true,
		useTransform : true
	});
	$('.bannerZone .b-play').on('click', function() {
		$('.bannerZone .area').slick('slickPlay');
				$('.bannerZone .b-stop').show();
				$(this).hide();
	});
	$('.bannerZone .b-stop').on('click', function() {
		$('.bannerZone .area').slick('slickPause');
				$('.bannerZone .b-play').show();
				$(this).hide();
	});
})


function textCounter (field, countfield, maxlimit) {
	if(field.value.length>maxlimit)
	{
		alert('허용된 길이를 초과했습니다.');
		field.value = field.value.substring(0, maxlimit);
	}
	else countfield.value = maxlimit-field.value.length;
}



//UNIQUENESS & PEOPLE UI/UX DEPT.
//PAGINGRESPONES VER 1.5
/*
버그수정
var pagingBtnWidth = 34;//페이징 숫자버튼 너비
var pagingCtrlWidth = 34*4;//페이징컨트롤 이전,다음,처음,마지막 너비
var totalPaging = 10;// 한번에 나오는 페이징 개수
마지막줄 100 // 갱신 시간 단위 1/1000
*/
$(function() {
	if ($('.pagination').length) {
	var pagination = $('.pagination');
	var pagingBtnWidth = 40;//페이징 숫자버튼 너비
	var pagingCtrlWidth = 160+24;//페이징컨트롤 이전,다음,처음,마지막 너비
	var minimumPaging = 3;
	var pagingCtrlView = true;
	var pagingType; // 디버그용도
	var visiblePagingNum;//보여줄 페이징 개수
	var item = pagination.find('li').not('.i');//페이징 중 컨트롤을 제외 한 숫자
	var totalPaging = item.length;// 한번에 나오는 페이징 개수
	var currentPage = item.index(item.parent().find('.active')); //활성화된 페이징
	var prevBtn = pagination.find('.prev')//이전버튼
	var nextBtn = pagination.find('.next')//다음버튼
	var firstBtn = pagination.find('.first')//처음
	var endBtn = pagination.find('.end');//마지막
	var paginationClone = pagination.clone()
	var href=item.find('a').eq(0).attr('href')
	var lastpage
	if (endBtn.hasClass('disabled')) {
		lastpage=item.eq(-1).text()
	}else{
		var pt = /(pageIndex\=)\d+/i;
		lastpage = pt.exec(endBtn.find('a').attr('href'));
		pt=/\d+/i;
		lastpage = pt.exec(lastpage)
	}

	//실제 동작 함수
	function resizeDiv(){
		var windowWith = $('.paginationSet').width();
		if (windowWith<=360) {
			visiblePagingNum=minimumPaging;
		}else{
			visiblePagingNum = Math.floor((windowWith-pagingCtrlWidth)/pagingBtnWidth);
			if (visiblePagingNum>totalPaging) {visiblePagingNum=totalPaging}
		}

		if (currentPage<minimumPaging) {
			pagingType = 'A';
			from = 0;
			to = visiblePagingNum;
		}else if(currentPage<totalPaging-2 ) {
			pagingType = 'B';
			from = Math.floor(currentPage-(visiblePagingNum/2))
			to = Math.floor(currentPage+(visiblePagingNum/2))
		}else{
			pagingType = 'C';
			from = totalPaging-visiblePagingNum;
			to = totalPaging;
		}
		if (from>item.length) {from=0}
		item.hide();
		for (var i = 0; i < totalPaging; i++) {
			if (i>=from&&i<=to) {
				item.eq(i).show()
			}
		}
		function linkreplace(target,argument) {
					target.find('a').attr('href',href.replace(/(pageIndex=)\w+/,'pageIndex='+argument))
					target.removeClass('disabled')
		}
		if (item.find('a').length>0) {
			//이전 페이지 링크변경
			if (currentPage>0 && item.eq(0).css('display')=='none') {
				prevBtn.html(item.find('a').eq(0).clone().html('<span class="s"><span>이전 <span class="t">목록으로 이동</span></span></span>'));
				linkreplace(prevBtn,Number(item.eq(from).text())-1);
			}else{
				prevBtn.html(paginationClone.find('.prev').html());
			}
			//다음버튼
			if (item.eq(-1).css('display')=='none') {
				nextBtn.html(item.find('a').eq(0).clone().html('<span class="s"><span>다음 <span class="t">목록으로 이동</span></span></span>'));
				linkreplace(nextBtn,Number(item.find('a:visible').eq(-1).text())+1)
			}else{
				nextBtn.html(paginationClone.find('.next').html());
			}

			//처음버튼
			if (item.eq(0).css('display')=='none') {
				firstBtn.html(item.find('a').eq(0).clone().html('<span class="s"><span>처음 <span class="t">목록으로 이동</span></span></span>'));
				linkreplace(firstBtn,1)
			}else{
				firstBtn.html(paginationClone.find('.first').html())
			}
			//마지막버튼
			if (item.eq(-1).css('display')=='none') {
				endBtn.html(item.find('a').eq(0).clone().html('<span class="s"><span>끝 <span class="t">목록으로 이동</span></span></span>'));
				linkreplace(endBtn,lastpage)
			}else{
				endBtn.html(paginationClone.find('.end').html())
			}
		}
		// pagination.find('.i').addClass('disabled').has('a').removeClass('disabled');
	}
	resizeDiv();
	(function($,sr){
		var debounce = function (func, threshold, execAsap) {
				var timeout;
				return function debounced () {
						var obj = this, args = arguments;
						function delayed () {
								if (!execAsap)
									func.apply(obj, args);
								timeout = null;
						};
						if (timeout)
								clearTimeout(timeout);
						else if (execAsap)
								func.apply(obj, args);
						timeout = setTimeout(delayed, threshold || 100);
				};
		}
		jQuery.fn[sr] = function(fn){  return fn ? this.bind('resize', debounce(fn)) : this.trigger(sr); };
	})(jQuery,'smartresize');
	$(window).smartresize(function(){
		resizeDiv();
	});
	}
});

/* sns */
$(function(){
	$('.sns-print .sns > a').click(function(e){
		e.stopPropagation();
		$(this).hide();
		$('.sns-print .dw > div').show(200);
	});
	$('body').click(function(){
		//e.stopPropagation();
		$('.sns-print .dw > div').hide(120, function(){$('.sns-print .sns > a').show()});
	});
})