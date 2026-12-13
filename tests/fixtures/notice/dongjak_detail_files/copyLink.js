/**
 * 기존의 각 플랫폼별 공유방식에서 링크복사기능으로 변경
 */

document.addEventListener("DOMContentLoaded", function() {
    document.querySelectorAll('.copy-link').forEach(function(button) {
        button.addEventListener("click", function(event) {
            event.preventDefault();

            const currentUrl = window.location.href;

            const textarea = document.createElement("textarea");
            textarea.value = currentUrl;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand("copy");
            document.body.removeChild(textarea);

            alert("URL이 클립보드에 복사되었습니다.\n붙여넣기를 하시면 URL이 입력됩니다");
        });
    });
});