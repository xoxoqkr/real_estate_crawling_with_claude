$(function(){
	$('.hmd-msw').click(function(){
		if (window.innerWidth >= 1024){
			if ($(this).hasClass('ac')){
				$(this).removeClass('ac');
				$('.all-menu-wp').slideUp(100);
			}else{
				$(this).addClass('ac');
				$('.all-menu-wp').slideDown(200);
			}
		};
	});
	$('.all-menu-bx a').unbind('focusout');
	$('.all-menu-bx a:last').focusout(function(){
		setTimeout(function(){
			if(! $('.all-menu-bx a:focus').length ){
				$('.hmd-msw').focus();
			}
		}, 50);
		
	});
});