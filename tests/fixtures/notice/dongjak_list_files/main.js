//메뉴
$(function() {
	$('#container *').each(function(index, el) {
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

	//  visual Slide
	$('.visualArea').slick({
		accessibility : true,	 // 키보드 이벤트 활성화
		adaptiveHeight : true, // 이미지 높이값에 맞추기
		dots : true,			//페이징 추가
		speed : 500,		// 이동 속도
		prevArrow  : '.visualPrev',	//이전 버튼
		nextArrow : '.visualNext',	//다음 버튼
		dotsClass : 'visualPaging', //페이징 클래스
			customPaging: function(slider, i) {
					var j = i+1;
					return $('<button type="button" data-role="none" role="button" tabindex="0"><span class="hidden">'+ j + '번째 슬라이드 보기</span></button>');
			},
		onAfterChange: function() {
			$('.slick-active > .anis').toggleClass('animated bounce');
		},
		autoplaySpeed : 7000,
		autoplay	:true,
		pauseOnHover : true,
		pauseOnDotsHover : true,
		useTransform : true
	});
	/*$('.visualPlay').on('click', function() { $('.visualArea').slick('slickPlay') });
	$('.visualStop').on('click', function() { $('.visualArea').slick('slickPause') });*/

	//  visual Slide
	$('.bizInfoArea').slick({
		accessibility : true,	 // 키보드 이벤트 활성화
		adaptiveHeight : true, // 이미지 높이값에 맞추기
		//dots : true,			//페이징 추가
		speed : 500,		// 이동 속도
		prevArrow  : '.bizPrev',	//이전 버튼
		nextArrow : '.bizNext',	//다음 버튼
		slidesToShow: 4,
		slidesToScroll: 4,
		responsive: [{
			breakpoint: 1380,
			settings: { slidesToShow: 3, slidesToScroll: 3, infinite: true }
		},
		{
			breakpoint: 768,
			settings: { slidesToShow: 2, slidesToScroll: 2, infinite: true }
		},
		{
			breakpoint: 480,
			settings: { slidesToShow: 2, slidesToScroll: 2, infinite: true }
		}],
		//dotsClass : 'visualPaging', //페이징 클래스
			customPaging: function(slider, i) {
					return $('<button type="button" data-role="none" role="button" tabindex="0"><span class="hidden">'+ i + 1 + '번째 슬라이드 보기</span></button>');
			},
		onAfterChange: function() {
			$('.slick-active > .anis').toggleClass('animated bounce');
		},
		autoplaySpeed : 7000,
		autoplay	:true,
		pauseOnHover : true,
		pauseOnDotsHover : true,
		useTransform : false
	});
	/*$('.visualPlay').on('click', function() { $('.visualArea>div').slick('slickPlay') });
	$('.visualStop').on('click', function() { $('.visualArea>div').slick('slickPause') });*/


	//  popupZone
	$('.popupZone .area').slick({
		accessibility : true,	 // 키보드 이벤트 활성화
		slidesToShow: 1,
		slidesToScroll: 1,
		adaptiveHeight : true, // 이미지 높이값에 맞추기
		dots : false,			//페이징 추가
		speed : 500,		// 이동 속도
		prevArrow  : '.prevPopup',	//이전 버튼
		nextArrow : '.nextPopup',	//다음 버튼
		//dotsClass : 'visualPaging', //페이징 클래스
			customPaging: function(slider, i) {
					return $('<button type="button" data-role="none" role="button" tabindex="0"><span class="hidden">'+ i + 1 + '번째 슬라이드 보기</span></button>');
			},
		onAfterChange: function() {
			$('popupZone .slick-active > .anis').toggleClass('animated bounce');
		},
		autoplaySpeed : 6000,
		autoplay	:true,
		pauseOnHover : true,
		pauseOnDotsHover : true,
		useTransform : true
	});
	$('.popupZone .playPopup').on('click', function() {
		$('.popupZone .area').slick('slickPlay');
				$('.popupZone .stopPopup').show();
				$(this).hide();
	});
	$('.popupZone .stopPopup').on('click', function() {
		$('.popupZone .area').slick('slickPause');
				$('.popupZone .playPopup').show();
				$(this).hide();
	});




	//분야별 종합정보
	var tab_area = $('.tab_area_1>ul>li>a')
	$(tab_area).bind('click focus' , function()    {
		imgOff($(tab_area))
		imgOn($(this))
		$(this).parent().addClass("on").siblings().removeClass("on");
		return false;
	});

	// 팝업존 리스트 보기
	$('#popup_list_con').hide()
	$('.list').bind('click' , function()    {
		$('#popup_list_con').show();
		//return false;
	});

	$('.popup_list_close').bind('click ' , function()    {
		$('#popup_list_con').hide();
		return false;
	});


	/* ANIMATED ITEMS */
		var ie8youtubeChk = false;
		var timeouts = [];
		$('.animated').appear({force_process:true});
		$(document.body).on('appear', function(event, $all_appeared_elements) {
				$all_appeared_elements.each(function(index) {
						var elem = $(this);
						var animation = elem.data('animation');
						this.stout=[];
						if ( !elem.hasClass('visible') ) {
								var animationDelay = elem.data('animation-delay');
								if ( animationDelay ) {

										if( navigator.appName.indexOf("Microsoft") > -1 ) // IE
										{
												if( navigator.appVersion.indexOf("MSIE 9") > -1 || navigator.appVersion.indexOf("MSIE 8") > -1 || navigator.appVersion.indexOf("MSIE 7") > -1) // IE8
												{
														setTimeout(function(){ elem.addClass( animation + " visible" );}, 0);
												}else{
														setTimeout(function(){ elem.addClass( animation + " visible" );}, animationDelay);   //IE9 이상
												}
										}else{
												// this.stout = setTimeout(function(){ elem.addClass( animation + " visible" );}, animationDelay);//IE가 아니면
												// timeouts.push(setTimeout(function(){ elem.addClass( animation + " visible" );}, animationDelay))
												this.stout.push(setTimeout(function(){ elem.addClass( animation + " visible" );}, animationDelay))
										}
								}else{
										elem.addClass( animation + " visible" );
								}
						}
						if (elem.hasClass('movie') ) {
								if( navigator.appName.indexOf("Microsoft") > -1 ) // IE
								{
										if( navigator.appVersion.indexOf("MSIE 9") > -1 || navigator.appVersion.indexOf("MSIE 8") > -1 || navigator.appVersion.indexOf("MSIE 7") > -1) // IE8
										{
												if (ie8youtubeChk==false) {
														$('iframe').each(function() {
																var url = $(this).attr("src");
																$(this).attr("src",url);
														});
														ie8youtubeChk = true;
												};
												// alert('ie8')
										}else{
												//IE9 이상
										}
								}else{
										//IE가 아니면
								}
						}
				})
		});
	$(".snsSet > ul > li > a.click").click(function(){
		$(".snsSet .cont").hide();
		$(".snsSet > ul > li > a").removeClass('on');
		$(".snsSet > ul > li > a > span").addClass('hidden');
		$(this).next().show();
		$(this).addClass('on');
		$(this).find("span").removeClass('hidden');
	});

	/* 2022 메인개편 적용	 */
	$('.glb-lk .f-lk > li > a').bind('focus mouseover',function(){
		if (window.innerWidth > 1024  ){
			if (! $(this).parents('li').hasClass('ac')){
				$('.glb-lk .f-lk > li > div').stop(true, true).slideUp(100);
				$('.glb-lk .f-lk > li').removeClass('ac');
				$(this).parents('li').addClass('ac');
				$(this).next('div').slideDown(200);
			}
		}
	});
	$('.glb-lk .f-lk > li').mouseleave(function(){
		$('.glb-lk .f-lk > li').removeClass('ac');
		$('.glb-lk .f-lk > li > div').slideUp(200);
	});
	$('.glb-lk .f-lk a').focusout(function(){
		if (window.innerWidth > 1024){
			setTimeout(function(){
				if($('.glb-lk .f-lk a:focus').length < 1){
					$('.glb-lk .f-lk > li').removeClass('ac');
					$('.glb-lk .f-lk > li > div').slideUp(200);
				}
			},100);
		}
	});
	$('.gd-hlk .lang_m').click(function(){
		if ($(this).hasClass('on')){
			$(this).removeClass('on');
			$(this).next('ul').slideUp(100);
		}else{
			$(this).addClass('on');
			$(this).next('ul').slideDown(200);
		}
	});
	$('.gd-hlk .lang-sl ul a, .gd-hlk .lang_m').focusout(function(){
		setTimeout(function(){
			if($('.gd-hlk .lang-sl ul a:focus').length < 1){
				$('.gd-hlk .lang_m').removeClass('on');
				$('.gd-hlk .lang-sl > ul').slideUp(100);
			}
		},100);
	});



	/*  menu  &  search  */
	$('.depth1 a').each(function(){
		if (! $(this).siblings().length){
			$(this).addClass('n-ls');
		}
	});

	$('.depth1 > li > a').bind('focus mouseover',function(){
		if (window.innerWidth > 1024){
			if ( $('.depth1 > li').hasClass('ac') ){
				$('.dp2-bx').hide();
				$('.depth1 > li').removeClass('ac');
				$(this).parents('.depth1 > li').addClass('ac');
				$(this).next('.dp2-bx').show();
			}else{
				$(this).parents('.depth1 > li').addClass('ac');
				$(this).next('.dp2-bx').slideDown(200);
			}
		}
	});

	$('.depth2 > li').mouseover(function(){
		if (window.innerWidth > 1024  ){
			$(".depth2 > li").removeClass('ac');
			$(this).addClass('ac');
		}
	});
	$('.depth2 > li  a').focus(function(){
		if (window.innerWidth > 1024  ){
			$('.depth2 > li').removeClass('ac');
			$(this).parents('.depth2 > li').addClass('ac');
		}
	});

	$('.header-bm').mouseleave(function(){
		if (window.innerWidth > 1024){
			$('.depth1 > li').removeClass('ac');
			$('.depth2 > li').removeClass('ac');
			$('.dp2-bx').slideUp(200);
		}
	});
	$('.depth1 a').focusout(function(){
		if (window.innerWidth > 1024){
			setTimeout(function(){
				if($('.depth1 a:focus').length < 1){
					$(".depth1 > li").removeClass('ac');
					$(".depth2 > li").removeClass('ac');
					$(".dp2-bx").slideUp(200);
				}
			},100);
		}
	});

	$('.menu-sw').click(function(){
		if (window.innerWidth <= 1024){
			$('.menu-box').css("right","-360px").animate({"right": "0"}, 200).show();
			$('.mo-mbg').show();
			$('.mo-srsw').removeClass('on');
			$('.header-search').slideUp(100);

			// 2026/11/27 모바일 메뉴 기본 선택
			var mobileMenu = $('.menu-box:visible');
			var firstMenu = mobileMenu.find('.depth1 > li > a:visible').first();

			if (mobileMenu.find('.depth1 > li.on:visible').length === 0){
			    firstMenu.trigger('click');
			}
			// 2026/11/27
		}else{
			if ($(this).hasClass('ac')){
				$(this).removeClass('ac');
				$('.all-menu-wp').slideUp(100);
				$('.all-menu-close').hide();
			}else{
				$(this).addClass('ac');
				$('.all-menu-wp').slideDown(200);
				$('.all-menu-close').show();
			}
		}
	});
	$('.all-menu-close').click(function(){
		$('.menu-sw').removeClass('ac');
		$('.all-menu-wp').slideUp(100);
		$(this).hide();
	});
	//all-menu-bx
	$('.all-menu-bx a, .all-menu-close').focusout(function(){
		if (window.innerWidth > 1024){
			setTimeout(function(){
				if($('.all-menu-bx a:focus').length + $('.all-menu-close:focus').length + $('.menu-sw:focus').length < 1){
					$('.menu-sw').removeClass('ac');
					$('.all-menu-wp').slideUp(100);
					$('.all-menu-close').hide();
				}
			},100);
		}
	});


	$('.mo-mclo').click(function(){
		$('.menu-box').animate({"right": "-360px"}, 200, function(){$('.menu-box').hide(); });
		$('.mo-mbg').hide();
	});
	$(".depth1 > li > a").not('.n-ls').click(function(e){
		if (window.innerWidth <= 1024 ){
			e.preventDefault();
			if ($(this).parent('li').hasClass('on')){
				$(".depth1 > li").removeClass('on');
				$(".depth1 > li .depth2").slideUp(100);
			}else{
				$(".depth1 > li").removeClass('on');
				$(".depth1 > li .depth2").slideUp(10);
				$(this).parent('li').addClass('on');
				$(this).parent('li').find('.depth2').slideDown(200);
			}
		}
	});
	$(".depth2 > li > a").not('.n-ls').click(function(e){
		if (window.innerWidth <= 1024 ){
			e.preventDefault();
			if ($(this).parent('li').hasClass('on')){
				$(".depth2 > li").removeClass('on');
				$(".depth2 > li > ul").slideUp(120);
			}else{
				$(".depth2 > li").removeClass('on');
				$(".depth2 > li > ul").slideUp(120);
				$(this).parent('li').addClass('on');
				$(this).parent('li').find('ul').slideDown(200);
			}
		}
	});

	$('.mo-srsw').click(function(){
		if ($(this).hasClass('on')){
			$(this).removeClass('on');
			$('.mo-mbg').hide();
			$('.header-search').slideUp(100);
		}else{
			$(this).addClass('on');
			$('.header-search').slideDown(200);
			$('.mo-mbg').show();
		}
	});

	$(window).on('load resize' , function(){
		if (window.innerWidth > 1024 ){
			$('.menu-box').removeAttr('style');
			$('.depth2').removeAttr('style');
			$('.depth2 ul').removeAttr('style');
			$('.mo-srsw').removeClass('on');
			$('.header-search').removeAttr('style');
			$('.mo-mbg').hide();
		}else{
			$('.dp2-bx').removeAttr('style');
		}
	});


	/* family site */

	$('.ft-familySite > li > a').click(function(){
		if ($(this).parents('li').hasClass('on')){
			$('.ft-familySite > li').removeClass('on');
			$('.ft-familySite > li > ul').slideUp(100);
		}else{
			$('.ft-familySite > li').removeClass('on');
			$('.ft-familySite > li > ul').slideUp(100);
			$(this).parents('li').addClass('on');
			$(this).next('ul').slideDown(200);
		}
	});
	$('.ft-familySite a').focusout(function(){
		var tar = $(this).parents('.ft-familySite > li');
		setTimeout(function(){
			if(tar.find('a:focus').length < 1){
				tar.removeClass('on');
				tar.find('ul').slideUp(100);
			}
		},100);
	});
	/* 2022 메인개편 적용	 */

});