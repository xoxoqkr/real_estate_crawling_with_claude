"""구청 고시·공고로 zone_stage.csv의 재개발 사업 단계를 최신화한다.

서울시 「정비사업 추진현황」(stage_seoul.py)은 분기 자료라 늦다. 이 스크립트는 대상 구 구청 홈페이지의
고시공고 게시판에서 조합설립인가, 사업시행계획인가, 분양공고, 관리처분계획인가 같은 고시를 읽어
고시일을 확인일로 하는 행을 zone_stage.csv에 병합한다. stage.lookup은 같은 구역이면 확인일이 가장 늦은 행을 쓰므로
고시 행이 서울시 행보다 우선한다.

  python stage_notice.py                         # .env.normal의 DISTRICTS (구별 어댑터가 있는 구만), 키워드별 1쪽
  python stage_notice.py --pages 3               # 처음 한 번: 키워드별 3쪽까지 (예전 고시까지 채우기)
  python stage_notice.py --dry-run               # 저장하지 않고 결과만 출력
  python stage_notice.py --from-json a.json ...  # 브라우저로 저장한 게시판 묶음(JSON)에서 읽기 (네트워크 안 씀)

출처 정찰 결과 (2026-11-20)
  - 관악구 /site/gwanak/ex/bbsNew/List.do?typeCode=1 (고시공고). robots.txt는 Googlebot에만 /site/gwanak/ex/bbs/를 막고
    이 게시판(bbsNew)과 다른 로봇은 막지 않음. 목록은 POST + 세션 csrfToken, 상세는 View.do?not_ancmt_mgt_no= (GET).
    고시 행은 '공고일자'가 비어 있어 '등록일'을 고시일로 쓴다.
  - 광진구 /portal/bbs/B0000378 (고시공고/입법예고). robots.txt가 이 경로를 Allow, Crawl-delay 10 → 요청 간격 10초 이상.
    목록은 GET(searchCnd=0 제목, searchWrd), 상세는 view.do?notAncmtMgtNo=. 2025년 9월 이전 고시는 B0000003(robots 비허용)이라 읽지 않음.
  - 토지이음 고시정보(eum.go.kr)는 지형도면이 붙는 고시(정비구역 지정 등)만 있고 조합설립·사업시행·관리처분 인가가 빠져 쓰지 않음.
  - 저작권: 두 구청 모두 공공누리 기준(출처 표시). 자동 수집 금지 조항은 없음. 결과의 출처에 고시번호, 비고에 URL을 남긴다.
"""
from __future__ import annotations

import argparse
import csv
import json
import random
import re
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path
from urllib.parse import urlencode

from lxml import html as lhtml

from stage import COLS, STAGES, normalize_stage
from stage_seoul import keyword_of

KEYWORDS = ["정비", "재개발", "재건축", "분양"]
USER_AGENT = "Mozilla/5.0 (compatible; zone-stage-notice/1.0; personal research, weekly)"
STAGE_ORDER = {name: i for i, (name, _) in enumerate(STAGES)}

# 제목 필터
RELATED = re.compile(r"정비|재개발|재건축|조합설립|추진위원회|사업시행|관리처분|분양|이주|착공|준공|이전고시")
# 단계가 아니라 절차 중간의 안내·행정 공고
EXCLUDE = re.compile(r"공람|열람|공청회|설명회|모집|선거|공시송달|재결|수용|환경영향|평가위원|안전점검|용역|입찰|채용|"
                     r"공원\s*조성|조성계획")
# 정비 핵심어가 없을 때만 거르는 말 (예: '신림7구역 … 정비구역 지정, 지구단위계획 결정'은 남김)
CORE = re.compile(r"정비구역|재개발|재건축|조합설립|추진위원회|사업시행|관리처분|분양|이전고시|준공")
EXCLUDE_IF_NO_CORE = re.compile(r"공원|도로|주차장|지구단위|특별건축|토지거래")
CANCEL = re.compile(r"취소|폐지|해산|실효|해제|직권")
SALE = re.compile(r"분양\s*(신청|공고)")
SALE_CONTEXT = re.compile(r"정비|재개발|재건축|구역|조합원")  # '도시텃밭 분양 공고' 같은 것 제외
# 신탁·모아타운 방식의 '사업시행자 지정'은 사업시행계획인가가 아니다. 단계 표에 없어 확인 대상으로 둔다
OPERATOR = re.compile(r"사업\s*시행자\s*(지정|고시)|시행자\s*지정")
CHANGE = re.compile(r"변경")
# 제목에서 구역명 뒤에 오는 사업 종류·절차 말
BIZ = re.compile(r"\s*(?:주택정비형|도시정비형|주택재개발|공공재개발|재개발|주택재건축|공공재건축|재건축|가로주택|소규모|자율주택|"
                 r"정비사업|정비계획|시장정비|조합설립|추진위원회|사업시행|관리처분|정비구역\s*지정|분양)")
_HEAD = r"서울특별시\s*(?:[가-힣]\s*){1,4}구\s*청\s*장"  # '광진구청장', '광 진 구 청 장'
NOTICE_DATE = [re.compile(r"고시\s*일자?\s*[:：]\s*(\d{4})\s*[.\-년]\s*(\d{1,2})\s*[.\-월]\s*(\d{1,2})"),
               re.compile(r"(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일\.?\s*" + _HEAD),
               re.compile(r"(\d{4})\s*\.\s*(\d{1,2})\s*\.\s*(\d{1,2})\s*\.?\s*" + _HEAD)]
# 본문의 「○○ 재건축정비사업 …」에서 구역명을 찾는다 (제목에 구역명이 없을 때). 법령 이름은 제외
BODY_NAME = re.compile(r"「([^」]{2,60}?(?:재건축|재개발|정비사업|가로주택)[^」]*)」")
RIGHTS_DATE = re.compile(r"권리\s*산정\s*기준일[^0-9]{0,30}(\d{4})\s*[.\-년]\s*(\d{1,2})\s*[.\-월]\s*(\d{1,2})")


@dataclass
class Notice:
    gu: str
    number: str          # 예: 고시 제2026-63호
    title: str
    date: str            # YYYY-MM-DD
    url: str
    detail_id: str = ""
    detail_text: str = ""
    extra: dict = field(default_factory=dict)

    @property
    def is_gosi(self) -> bool:
        return bool(re.search(r"고시\s*제", self.number))

    @property
    def source(self) -> str:
        num = re.sub(r"^서울특별시\s*\S+구\s*", "", self.number).strip()
        return f"{self.gu} {num}"


def _text(el) -> str:
    return re.sub(r"\s+", " ", el.text_content()).strip() if el is not None else ""


def _date(s: str) -> str:
    s = (s or "").strip()
    m = re.search(r"(\d{4})[.\-]?(\d{2})[.\-]?(\d{2})", s)
    if not m or not 1 <= int(m.group(2)) <= 12:
        return ""
    day = m.group(3) if m.group(3) != "00" else "01"  # 사이트가 일자를 모르는 고시를 '2019-12-00'처럼 적기도 한다
    return f"{m.group(1)}-{m.group(2)}-{day}"


def _rows(doc):
    return doc.xpath("//table//tbody/tr")


# ---------------------------------------------------------------- 구별 어댑터
class Adapter:
    gu = ""
    base = ""
    delay = (3.0, 6.0)  # 쪽 사이 간격(초)

    def __init__(self, session=None):
        self.session = session

    # 네트워크
    def wait(self):
        time.sleep(random.uniform(*self.delay))

    def fetch_list(self, keyword: str, page: int) -> str:
        raise NotImplementedError

    def fetch_detail(self, notice: Notice) -> str:
        r = self.session.get(notice.url, timeout=30)
        r.raise_for_status()
        return r.text

    # 해석 (네트워크 없음, 테스트 대상)
    def parse_list(self, page_html: str) -> list[Notice]:
        raise NotImplementedError

    @staticmethod
    def parse_detail(page_html: str) -> str:
        doc = lhtml.fromstring(page_html)
        for bad in doc.xpath("//script|//style"):
            bad.drop_tree()
        return _text(doc)


class GwanakAdapter(Adapter):
    gu = "관악구"
    base = "https://www.gwanak.go.kr"
    LIST = "/site/gwanak/ex/bbsNew/List.do?typeCode=1"
    VIEW = "/site/gwanak/ex/bbsNew/View.do?typeCode=1&not_ancmt_mgt_no={id}"
    _csrf = ""

    def _token(self) -> str:
        if not self._csrf:
            r = self.session.get(self.base + self.LIST, timeout=30)
            r.raise_for_status()
            doc = lhtml.fromstring(r.text)
            # 2026-12 이전에는 폼 입력칸, 이후에는 <meta name="_csrf">에 있음 (둘 다 csrfToken 필드로 보내면 통함)
            v = (doc.xpath("//form[@id='BbsNewFVo']//input[@name='csrfToken']/@value")
                 or doc.xpath("//meta[@name='_csrf']/@content"))
            if not v:
                raise RuntimeError("관악구 게시판 csrfToken을 찾지 못함 (게시판 구조 변경?)")
            self._csrf = v[0]
            self.wait()
        return self._csrf

    def fetch_list(self, keyword: str, page: int) -> str:
        data = {"pageIndex": page, "searchStartDate": "", "searchEndDate": "", "tgtTypeCd": "NOT_ANCMT_SJ",
                "searchKey": keyword, "pageUnit": 30, "csrfToken": self._token()}
        r = self.session.post(self.base + self.LIST, data=data, timeout=30)
        r.raise_for_status()
        return r.text

    def parse_list(self, page_html: str) -> list[Notice]:
        out = []
        for tr in _rows(lhtml.fromstring(page_html)):
            c = [_text(td) for td in tr.xpath("./td")]
            if len(c) < 7:
                continue
            onclick = " ".join(tr.xpath(".//a/@onclick"))
            m = re.search(r"'([^']+)'", onclick)
            nid = m.group(1) if m else ""
            # 열: 번호, 공고번호, 제목, 공고일자, 마감일자, 담당부서, 등록일, 조회수. 고시는 공고일자가 비어 있음
            out.append(Notice(gu=self.gu, number=c[1], title=c[2], date=_date(c[3]) or _date(c[6]),
                              url=self.base + self.VIEW.format(id=nid) if nid else "", detail_id=nid,
                              extra={"부서": c[5]}))
        return out


class GwangjinAdapter(Adapter):
    gu = "광진구"
    base = "https://www.gwangjin.go.kr"
    LIST = "/portal/bbs/B0000378/list.do"
    delay = (10.5, 13.0)  # robots.txt Crawl-delay: 10

    def fetch_list(self, keyword: str, page: int) -> str:
        q = urlencode({"menuNo": "200192", "pageIndex": page, "searchCnd": "0", "searchWrd": keyword})
        r = self.session.get(f"{self.base}{self.LIST}?{q}", timeout=30)
        r.raise_for_status()
        return r.text

    def parse_list(self, page_html: str) -> list[Notice]:
        out = []
        for tr in _rows(lhtml.fromstring(page_html)):
            c = [_text(td) for td in tr.xpath("./td")]
            if len(c) < 6:
                continue
            href = (tr.xpath(".//a/@href") or [""])[0]
            m = re.search(r"notAncmtMgtNo=(\d+)", href)
            nid = m.group(1) if m else ""
            url = f"{self.base}/portal/bbs/B0000378/view.do?notAncmtMgtNo={nid}&menuNo=200192" if nid else ""
            # 열: 번호, 공고번호, 진행사항, 공고명, 담당부서, 공고시작일, 공고종료일
            out.append(Notice(gu=self.gu, number=c[1], title=c[3], date=_date(c[5]), url=url, detail_id=nid,
                              extra={"부서": c[4]}))
        return out


class GuroAdapter(Adapter):
    """구로구 고시공고 게시판(bbsNo=663). 목록은 GET, 제목 검색은 searchCnd=SJ + searchKrwd.

    robots.txt가 첨부파일 저장소(/repository/bbs/663/)를 막으므로 첨부(hwpx)는 받지 않고 게시판 화면만 읽는다.
    본문이 첨부 안에 있어 상세 페이지에는 고시일이 없고, 그래서 고시일은 작성일(게시일)을 쓴다.
    """
    gu = "구로구"
    base = "https://www.guro.go.kr"
    LIST = "/www/selectBbsNttList.do"
    VIEW = "/www/selectBbsNttGosiView.do?bbsNo=663&nttNo={id}&key=1791"

    def fetch_list(self, keyword: str, page: int) -> str:
        q = urlencode({"bbsNo": "663", "key": "1791", "searchCnd": "SJ", "searchKrwd": keyword, "pageIndex": page})
        r = self.session.get(f"{self.base}{self.LIST}?{q}", timeout=30)
        r.raise_for_status()
        return r.text

    def parse_list(self, page_html: str) -> list[Notice]:
        out = []
        for tr in _rows(lhtml.fromstring(page_html)):
            c = [_text(td) for td in tr.xpath("./td")]
            if len(c) < 6:
                continue
            m = re.search(r"nttNo=(\d+)", " ".join(tr.xpath(".//a/@href")))
            nid = m.group(1) if m else ""
            # 열: 번호, 구분, 고시공고번호, 제목, 부서, 작성일. 새 글은 제목 끝에 NEW가 붙는다
            title = re.sub(r"\s*NEW$", "", c[3])
            out.append(Notice(gu=self.gu, number=c[2], title=title, date=_date(c[5]),
                              url=self.base + self.VIEW.format(id=nid) if nid else "", detail_id=nid,
                              extra={"부서": c[4], "구분": c[1]}))
        return out

# """
# class YdpAdapter(Adapter):
#     """영등포구 고시공고(selectEminwonList.do). **내려받기 없이 사람이 브라우저로 저장한 HTML만 해석한다.**

#     영등포구청 robots.txt가 'Disallow: /'(전체 차단)이고 목록 요청에 csSignature(요청 서명)가 붙어 있어 자동 수집하지 않는다.
#     사용: 브라우저에서 목록·상세 페이지를 'HTML만' 저장한 뒤
#       python stage_notice.py --gu 영등포구 --from-html ydp_list.html ydp_detail.html
#     첨부파일(hwpx 등)은 읽지 않는다. 고시일 줄이 없으면 등록일을 쓴다.
#     """
#     gu = "영등포구"
#     base = "https://www.ydp.go.kr"
#     OFFLINE = "robots.txt가 전체 차단이라 자동 수집을 하지 않습니다. 브라우저로 저장한 HTML을 --from-html로 읽으세요."

#     def fetch_list(self, keyword: str, page: int) -> str:
#         raise RuntimeError(self.OFFLINE)

#     def fetch_detail(self, notice: Notice) -> str:
#         raise RuntimeError(self.OFFLINE)

#     @staticmethod
#     def page_kind(page_html: str) -> str:
#         """저장된 페이지가 'list' 인지 'detail' 인지 (표 캡션으로). 모르면 ''."""
#         doc = lhtml.fromstring(page_html)
#         cap = " ".join(_text(c) for c in doc.xpath("//table//caption"))
#         return "list" if "목록" in cap else "detail" if "상세보기" in cap else ""

#     @staticmethod
#     def detail_id(page_html: str) -> str:
#         """상세 페이지의 notAncmtMgtNo. 브라우저가 파일 첫머리에 남기는 'saved from url' 주석에서 찾는다."""
#         m = re.search(r"notAncmtMgtNo=(\d+)", page_html[:2000])
#         return m.group(1) if m else ""

#     def parse_list(self, page_html: str) -> list[Notice]:
#         out = []
#         for tr in _rows(lhtml.fromstring(page_html)):
#             c = [_text(td) for td in tr.xpath("./td")]
#             if len(c) < 4:
#                 continue
#             href = (tr.xpath(".//a/@href") or [""])[0]
#             m = re.search(r"notAncmtMgtNo=(\d+)", href)
#             nid = m.group(1) if m else ""
#             # 열: 공고번호, 제목, 담당부서, 등록일
#             out.append(Notice(gu=self.gu, number=c[0], title=c[1], date=_date(c[3]),
#                               url=href if href.startswith("http") else self.base + href, detail_id=nid,
#                               extra={"부서": c[2]}))
#         return out

#     @staticmethod
#     def parse_detail(page_html: str) -> str:
#         """본문 표(div.bbs__view)의 글자. '파일' 행(첨부)은 뺀다."""
#         doc = lhtml.fromstring(page_html)
#         rows = doc.xpath("//div[contains(@class,'bbs__view')]//table//tr") or doc.xpath("//table//tr")
#         parts = []
#         for tr in rows:
#             cells = [_text(x) for x in tr.xpath("./th|./td")]
#             if cells and cells[0] == "파일":
#                 continue
#             parts.append(" ".join(c for c in cells if c))
#         return " ".join(p for p in parts if p)


# # 자동 수집 어댑터. 영등포구(robots.txt 'Disallow: /')와 동작구(알려진 봇·검색엔진 외 '*'에 'Disallow: /')는 여기 넣지 않는다.
# # 영등포구는 저장된 HTML만 읽는 YdpAdapter를 OFFLINE_ADAPTERS로 따로 두고, 동작구는 서울시 자료와 수동 입력(출처 '수동')을 쓴다.
# ADAPTERS = {a.gu: a for a in (GwanakAdapter, GwangjinAdapter, GuroAdapter)}
# OFFLINE_ADAPTERS = {YdpAdapter.gu: YdpAdapter}
# """
class YdpAdapter(Adapter):
    """영등포구 고시공고(selectEminwonList.do). 온라인 자동 수집과 저장된 HTML(--from-html) 모두 지원."""
    gu = "영등포구"
    base = "https://www.ydp.go.kr"
    LIST = "/www/selectEminwonList.do"
    MENU_PARAMS = {"menuFlag": "01", "key": "2851"}
    delay = (5.0, 8.0)
    _sig = ""

    def _signature(self) -> str:
        """최초 목록 페이지에서 csSignature 값을 추출해 세션에 유지한다."""
        if not self._sig:
            q = urlencode(self.MENU_PARAMS)
            r = self.session.get(f"{self.base}{self.LIST}?{q}", timeout=30)
            r.raise_for_status()
            doc = lhtml.fromstring(r.text)
            # hidden input 또는 페이지 내 링크의 csSignature 파라미터 추출
            sig = doc.xpath("//input[@name='csSignature']/@value")
            if sig:
                self._sig = sig[0]
            else:
                m = re.search(r"csSignature=([^&\"']+)", r.text)
                self._sig = m.group(1) if m else ""
            self.wait()
        return self._sig

    def fetch_list(self, keyword: str, page: int) -> str:
        sig = self._signature()
        params = {
            **self.MENU_PARAMS,
            "pageIndex": page,
            "searchCnd": "B_Subject",       # 제목 검색 (전체는 all)
            "searchKrwd": keyword,
        }
        if sig:
            params["csSignature"] = sig
        r = self.session.get(f"{self.base}{self.LIST}?{urlencode(params)}", timeout=30)
        r.raise_for_status()
        return r.text

    def fetch_detail(self, notice: Notice) -> str:
        # parse_list에서 href를 추출할 때 이미 csSignature가 포함된 전체 URL이 생성됨
        r = self.session.get(notice.url, timeout=30)
        r.raise_for_status()
        return r.text

    @staticmethod
    def page_kind(page_html: str) -> str:
        """저장된 페이지가 'list' 인지 'detail' 인지 (표 캡션으로). 모르면 ''."""
        doc = lhtml.fromstring(page_html)
        cap = " ".join(_text(c) for c in doc.xpath("//table//caption"))
        return "list" if "목록" in cap else "detail" if "상세보기" in cap else ""

    @staticmethod
    def detail_id(page_html: str) -> str:
        """상세 페이지의 notAncmtMgtNo. 브라우저가 파일 첫머리에 남기는 'saved from url' 주석에서 찾는다."""
        m = re.search(r"notAncmtMgtNo=(\d+)", page_html[:2000])
        return m.group(1) if m else ""

    def parse_list(self, page_html: str) -> list[Notice]:
        out = []
        for tr in _rows(lhtml.fromstring(page_html)):
            c = [_text(td) for td in tr.xpath("./td")]
            if len(c) < 4:
                continue
            href = (tr.xpath(".//a/@href") or [""])[0]
            m = re.search(r"notAncmtMgtNo=(\d+)", href)
            nid = m.group(1) if m else ""
            # href가 './selectEminwonView.do?...' 형태의 상대경로일 경우 '/www/' 경로 보정
            if href.startswith("./"):
                full_url = f"{self.base}/www/{href[2:]}"
            elif href.startswith("http"):
                full_url = href
            elif href.startswith("/"):
                full_url = f"{self.base}{href}"
            else:
                full_url = f"{self.base}/www/{href}"

            # 열: 공고번호, 제목, 담당부서, 등록일
            out.append(Notice(gu=self.gu, number=c[0], title=c[1], date=_date(c[3]),
                              url=full_url, detail_id=nid,
                              extra={"부서": c[2]}))
        return out

    @staticmethod
    def parse_detail(page_html: str) -> str:
        """본문 표(div.bbs__view)의 글자. '파일' 행(첨부)은 뺀다."""
        doc = lhtml.fromstring(page_html)
        rows = doc.xpath("//div[contains(@class,'bbs__view')]//table//tr") or doc.xpath("//table//tr")
        parts = []
        for tr in rows:
            cells = [_text(x) for x in tr.xpath("./th|./td")]
            if cells and cells[0] == "파일":
                continue
            parts.append(" ".join(c for c in cells if c))
        return " ".join(p for p in parts if p)

class DongjakAdapter(Adapter):
    """동작구 고시공고(dongjak.eminwon.seoul.kr 새올전자민원창구). 온라인 자동 수집과 저장된 HTML 모두 지원."""
    gu = "동작구"
    base = "https://dongjak.eminwon.seoul.kr"
    ACTION = "/emwp/gov/mogaha/ntis/web/ofr/action/OfrAction.do"
    delay = (4.0, 7.0)

    def fetch_list(self, keyword: str, page: int) -> str:
        from urllib.parse import urlencode
        params = [
            ("pageIndex", str(page)),
            ("jndinm", "OfrNotAncmtEJB"),
            ("context", "NTIS"),
            ("method", "selectListOfrNotAncmt"),
            ("methodnm", "selectListOfrNotAncmtHomepage"),
            ("not_ancmt_mgt_no", ""),
            ("homepage_pbs_yn", "Y"),
            ("subCheck", "Y"),
            ("ofr_pageSize", "10"),
            ("not_ancmt_se_code", "01,04"),
            ("cha_dep_code_nm", ""),
            ("not_ancmt_sj", keyword),
        ]
        body = urlencode(params, encoding="euc-kr")
        r = self.session.post(
            self.base + self.ACTION,
            data=body,
            headers={"Content-Type": "application/x-www-form-urlencoded; charset=euc-kr"},
            timeout=30,
        )
        r.raise_for_status()
        r.encoding = r.apparent_encoding or "euc-kr"
        return r.text

    def fetch_detail(self, notice: Notice) -> str:
        if not notice.detail_id:
            return ""
        data = {
            "jndinm": "OfrNotAncmtEJB",
            "context": "NTIS",
            "method": "selectOfrNotAncmt",
            "methodnm": "selectOfrNotAncmtRegst",
            "homepage_pbs_yn": "Y",
            "subCheck": "Y",
            "not_ancmt_mgt_no": notice.detail_id,
        }
        r = self.session.post(self.base + self.ACTION, data=data, timeout=30)
        r.raise_for_status()
        r.encoding = r.apparent_encoding or "euc-kr"
        detail_html = r.text

        if notice.extra.get("제목잘림"):
            parts = self._detail_parts(detail_html)
            if parts.get("제목"):
                notice.title = parts["제목"]
        return detail_html
    
    @staticmethod
    def page_kind(page_html: str) -> str:
        """'list'(고시공고 표), 'detail'(div.view 본문), 'shell'(iframe만 있는 껍데기 화면), 모르면 ''."""
        doc = lhtml.fromstring(page_html)
        if doc.xpath("//table[.//caption[contains(., '고시공고')]]//tbody/tr"):
            return "list"
        if doc.xpath("//div[contains(@class, 'view')]/p[@class='subject']"):
            return "detail"
        if doc.xpath("//iframe[contains(@title, '고시')]/@src"):
            return "shell"
        return ""

    @staticmethod
    def shell_target(page_html: str, folder: Path) -> Path | None:
        """껍데기 화면의 iframe(제목에 '고시')이 가리키는, 같이 저장된 파일 경로. 없으면 None."""
        src = (lhtml.fromstring(page_html).xpath("//iframe[contains(@title, '고시')]/@src") or [""])[0]
        if not src or src.startswith(("http:", "https:")):
            return None
        p = (Path(folder) / src).resolve()
        return p if p.is_file() else None

    def parse_list(self, page_html: str) -> list[Notice]:
        out = []
        doc = lhtml.fromstring(page_html)
        for tr in doc.xpath("//table[.//caption[contains(., '고시공고')]]//tbody/tr"):
            c = [_text(td) for td in tr.xpath("./td")]
            if len(c) < 5:
                continue
            m = re.search(r"searchDetail\('(\d+)'\)", " ".join(tr.xpath(".//@onclick")))
            nid = m.group(1) if m else ""
            # 상세 URL도 고유번호 기준으로 기록해 CSV 비고란에 남김
            detail_url = f"{self.base}{self.ACTION}?method=selectOfrNotAncmt&methodnm=selectOfrNotAncmtHomepage&not_ancmt_mgt_no={nid}" if nid else ""
            # 열: 번호, 고시공고번호, 제목, 담당부서, 등록일. 긴 제목은 '...'로 잘려 있다
            out.append(Notice(gu=self.gu, number=c[1], title=c[2], date=_date(c[4]), url=detail_url, detail_id=nid,
                              extra={"부서": c[3], "제목잘림": c[2].endswith("...")}))
        return out

    @staticmethod
    def _detail_parts(page_html: str) -> dict:
        doc = lhtml.fromstring(page_html)
        view = (doc.xpath("//div[contains(@class, 'view')]") or [doc])[0]
        fields = {}
        for dt in view.xpath(".//dl/dt"):
            dd = dt.getnext()
            if dd is not None and dd.tag == "dd":
                fields[_text(dt)] = _text(dd)
        body = " ".join(_text(b) for b in view.xpath(".//div[contains(@class, 'dbData')]"))
        return {"제목": _text((view.xpath(".//p[@class='subject']") or [None])[0]), "필드": fields, "본문": body}

    @staticmethod
    def parse_detail(page_html: str) -> str:
        """제목, 구분·번호·등록일·담당부서, 본문(div.dbData). '첨부파일' 칸은 뺀다."""
        p = DongjakAdapter._detail_parts(page_html)
        meta = " ".join(f"{k} {v}" for k, v in p["필드"].items() if k != "첨부파일" and v)
        return " ".join(x for x in (p["제목"], meta, p["본문"]) if x)

    @staticmethod
    def notice_from_detail(page_html: str) -> "Notice | None":
        """목록 없이 상세 페이지만 있을 때 고시 한 건을 만든다 (제목 전체, 번호, 등록일이 상세에 있다)."""
        p = DongjakAdapter._detail_parts(page_html)
        number, title = p["필드"].get("고시공고번호", ""), p["제목"]
        if not (number and title):
            return None
        return Notice(gu=DongjakAdapter.gu, number=number, title=title, date=_date(p["필드"].get("등록일", "")),
                      url="", detail_id="", detail_text=DongjakAdapter.parse_detail(page_html),
                      extra={"부서": p["필드"].get("담당부서", "")})


ADAPTERS = {a.gu: a for a in (GwanakAdapter, GwangjinAdapter, GuroAdapter, YdpAdapter, DongjakAdapter)}
OFFLINE_ADAPTERS = {YdpAdapter.gu: YdpAdapter, DongjakAdapter.gu: DongjakAdapter} # 저장된 HTML만 읽는 구


# ---------------------------------------------------------------- 공통 해석
def clean_title(title: str) -> str:
    t = re.sub(r"[「」『』\"“”]", " ", title or "")
    return re.sub(r"\s+", " ", t).strip()


def stage_text(title: str) -> str:
    """normalize_stage에 넘길 문장. 이름 안의 말이 단계로 잘못 잡히지 않게 다듬는다."""
    t = clean_title(title)
    t = t.replace("조합설립추진위원회", "추진위원회")
    t = re.sub(r"재정비촉진(구역|지구)", "", t)  # '정비구역'으로 잡히지 않게
    return t


def zone_name(title: str, gu: str = "") -> str:
    """제목에서 구역명(사업 종류 앞부분)을 뽑는다. 앞부분이 비면 괄호 안을 본다."""
    t = clean_title(title)
    t = re.sub(r"^(서울특별시\s*)?(관악구|광진구|구로구|영등포구)?\s*", "", t)
    t = re.sub(r"^\(가칭\)\s*", "", t)
    for part in [t] + re.findall(r"\(([^)]*)\)", t) + re.findall(r"\[([^\]]*)\]", t):  # 구역명이 (…) 또는 […] 안에 있기도 함
        m = BIZ.search(part)
        name = (part[:m.start()] if m else "").strip(" ,·-")
        name = re.sub(r"\s*(일대|일원)$", "", name)
        if len(re.sub(r"\s", "", name)) >= 2:
            return name
    return ""


def zone_keyword(name: str) -> str:
    kw = keyword_of(name)
    kw = re.sub(r"(?<=[가-힣])제(?=\d)", "", kw)  # 봉천제4-1-3 → 봉천4-1-3 (서울시 자료 표기와 맞춤)
    kw = re.sub(r"[,·ㆍ.]", "", kw)  # 뉴서울아파트, 개나리·열망연립 → 뉴서울아파트개나리열망연립
    return kw


def business_type(title: str) -> str:
    for pat, name in [(r"가로주택", "가로주택정비사업"), (r"소규모\s*재건축", "소규모재건축"), (r"소규모\s*재개발", "소규모재개발"),
                      (r"자율주택", "자율주택정비사업"), (r"시장정비", "시장정비사업"), (r"재건축", "재건축"),
                      (r"도시정비형", "도시정비형 재개발"), (r"재개발|재정비촉진", "주택정비형 재개발")]:
        if re.search(pat, title):
            return name
    return ""


def rights_date(text: str) -> str:
    m = RIGHTS_DATE.search(text or "")
    return f"{m.group(1)}-{int(m.group(2)):02d}-{int(m.group(3)):02d}" if m else ""


def notice_date(text: str) -> str:
    """상세 본문의 고시일(예: '고시일자: 2026. 6. 26.', '2026년 10월 26일 서울특별시 광진구청장')."""
    for pat in NOTICE_DATE:
        m = pat.search(text or "")
        if m:
            return f"{m.group(1)}-{int(m.group(2)):02d}-{int(m.group(3)):02d}"
    return ""


def classify(n: Notice) -> tuple[str, dict]:
    """(결과, 정보). 결과: 대상, 무관, 확인필요, 해석불가."""
    t = clean_title(n.title)
    if not RELATED.search(t) or EXCLUDE.search(t) or (EXCLUDE_IF_NO_CORE.search(t) and not CORE.search(t)):
        return "무관", {}
    sale = bool(SALE.search(t) and SALE_CONTEXT.search(t))
    if not n.is_gosi and not sale:  # 공고는 정비사업 분양신청 공고만 단계 정보로 쓴다
        return "무관", {}
    if SALE.search(t) and not sale:
        return "무관", {}
    if CANCEL.search(t):
        name = zone_name(t, n.gu)
        return "확인필요", {"사유": "취소·폐지·해산·실효·해제 고시", "취소": True,
                          "구역키워드": zone_keyword(name) if name else ""}
    if OPERATOR.search(t):
        return "확인필요", {"사유": "사업시행자 지정(신탁·모아타운 등). 사업시행계획인가가 아님"}
    stage = "분양신청" if sale else normalize_stage(stage_text(t))
    if not stage:
        return "해석불가", {"사유": "단계를 못 찾거나 여러 단계가 섞임"}
    name = zone_name(t, n.gu)
    if not name:  # 제목에 구역명이 없으면 본문 「…」에서
        for m in BODY_NAME.finditer(n.detail_text or ""):
            if "법" not in m.group(1)[-3:] and "조례" not in m.group(1):
                name = zone_name(m.group(1), n.gu)
                if name:
                    break
    kw = zone_keyword(name) if name else ""
    if len(kw) < 2:
        return "해석불가", {"사유": "제목에서 구역명을 못 뽑음", "단계": stage}
    if not n.date:
        return "해석불가", {"사유": "고시일 없음", "단계": stage}
    return "대상", {"단계": stage, "구역명": name, "구역키워드": kw, "변경": bool(CHANGE.search(t)),
                  "사업유형": business_type(t)}


# ---------------------------------------------------------------- 병합
def read_table(csv_path: Path) -> list[dict]:
    if not Path(csv_path).exists():
        return []
    with open(csv_path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def write_table(csv_path: Path, rows: list[dict]):
    Path(csv_path).parent.mkdir(parents=True, exist_ok=True)
    with open(csv_path, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=COLS, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows)


def merge(notices: list[Notice], csv_path: Path, dry_run: bool = False, log=print) -> dict:
    """고시를 zone_stage.csv에 병합하고 구별 집계를 돌려준다.

    병합 키는 (자치구, 구역키워드, 출처). 같은 키는 고시일이 더 늦을 때만 갱신한다.
    서울시 자료 행과 사람이 적은 행(다른 출처)은 건드리지 않는다.
    같은 구역에 이미 더 높은 단계가 기록돼 있으면(변경 고시가 단계를 되돌리는 경우 등) 쓰지 않고 '확인 필요'로 남긴다.
    """
    rows = read_table(csv_path)
    index = {((r.get("자치구") or "").strip(), (r.get("구역키워드") or "").strip(), (r.get("출처") or "").strip()): i
             for i, r in enumerate(rows)}
    stats: dict[str, dict] = {}
    # 같은 구역에 더 늦은 취소·폐지 고시가 있으면 그 앞의 고시는 쓰지 않는다 (예: 조합설립인가 → 조합설립인가 취소)
    cancelled: dict[tuple, str] = {}
    for n in notices:
        r, info = classify(n)
        if info.get("취소") and info.get("구역키워드"):
            k = (n.gu, info["구역키워드"])
            cancelled[k] = max(cancelled.get(k, ""), n.date)
    for n in notices:
        st = stats.setdefault(n.gu, {"읽음": 0, "추가": 0, "갱신": 0, "건너뜀": 0, "해석불가": 0, "확인필요": 0, "무관": 0})
        st["읽음"] += 1
        result, info = classify(n)
        if result == "무관":
            st["무관"] += 1
            continue
        if result != "대상":
            st[result] += 1
            log(f"  [{n.gu}] {result}: {n.number} {n.title} ({info.get('사유', '')}) {n.url}")
            continue
        kw, stage, gu = info["구역키워드"], info["단계"], n.gu
        if n.date <= cancelled.get((gu, kw), ""):
            st["확인필요"] += 1
            log(f"  [{gu}] 확인필요: {n.number} {n.title} → 이후 취소·폐지 고시({cancelled[(gu, kw)]})가 있어 쓰지 않음")
            continue
        same_zone = [r for r in rows if (r.get("자치구") or "").strip() == gu and (r.get("구역키워드") or "").strip() == kw]
        known = [normalize_stage(r.get("단계")) for r in same_zone]
        top = max((STAGE_ORDER[s] for s in known if s), default=-1)
        if STAGE_ORDER[stage] < top:
            st["확인필요"] += 1
            log(f"  [{gu}] 확인필요: {n.number} {n.title} → '{stage}'이지만 '{kw}'에 더 높은 단계가 이미 있어 쓰지 않음")
            continue
        kind = next((r.get("사업유형") for r in same_zone if (r.get("사업유형") or "").strip()), "") or info["사업유형"]
        notes = []
        if info["변경"]:
            notes.append("변경")
        if "정정" in n.title:
            notes.append("정정")
        rd = rights_date(n.detail_text)
        if rd:
            notes.append(f"권리산정기준일 {rd}")
        notes += [f"원 제목 {clean_title(n.title)}", f"URL {n.url}" if n.url else ""]
        date = notice_date(n.detail_text) or n.date  # 본문 고시일이 있으면 그것, 없으면 게시일
        new = {"구역키워드": kw, "자치구": gu, "단계": stage, "확인일": date, "출처": n.source, "사업유형": kind,
               "비고": "; ".join(x for x in notes if x)}
        key = (gu, kw, n.source)
        if key in index:
            if date > (rows[index[key]].get("확인일") or ""):
                rows[index[key]] = new
                st["갱신"] += 1
            else:
                st["건너뜀"] += 1
        else:
            index[key] = len(rows)
            rows.append(new)
            st["추가"] += 1
    if not dry_run:
        write_table(csv_path, rows)
    return stats


# ---------------------------------------------------------------- 실행
def needs_detail(n: Notice) -> bool:
    r, _ = classify(n)
    return r == "대상" and bool(n.url)


def collect_online(gu: str, keywords: list[str], pages: int, log=print) -> list[Notice]:
    import requests
    s = requests.Session()
    s.headers["User-Agent"] = USER_AGENT
    ad = ADAPTERS[gu](s)
    seen, out = set(), []
    for kw in keywords:
        for p in range(1, pages + 1):
            items = ad.parse_list(ad.fetch_list(kw, p))
            ad.wait()
            for n in items:
                if n.detail_id and n.detail_id not in seen:
                    seen.add(n.detail_id)
                    out.append(n)
            if not items:
                break
    for n in out:
        if needs_detail(n):
            try:
                n.detail_text = ad.parse_detail(ad.fetch_detail(n))
            except Exception as e:  # noqa: BLE001 - 상세를 못 읽어도 목록 정보로 병합한다
                log(f"  [{gu}] 상세 읽기 실패: {n.number} ({e})")
            ad.wait()
    return out


def collect_from_json(path: Path) -> list[Notice]:
    """브라우저에서 저장한 묶음: {"gu": .., "pages": [{"html": ..}], "details": {id: html}}"""
    b = json.loads(Path(path).read_text(encoding="utf-8"))
    ad = ADAPTERS[b["gu"]]()
    seen, out = set(), []
    for pg in b.get("pages", []):
        for n in ad.parse_list(pg["html"]):
            if n.detail_id not in seen:
                seen.add(n.detail_id)
                out.append(n)
    for n in out:
        if n.detail_id in b.get("details", {}):
            n.detail_text = ad.parse_detail(b["details"][n.detail_id])
    return out


def collect_from_saved(gu: str, files: list[Path]) -> list[Notice]:
    """브라우저로 저장한 목록·상세 HTML에서 읽는다 (네트워크 안 씀). 상세는 notAncmtMgtNo나 공고번호로 목록과 잇는다.

    동작구처럼 화면이 iframe 껍데기인 경우(page_kind == 'shell')에는 같이 저장된 iframe 파일을 따라가 읽는다.
    목록에 없는 상세는 notice_from_detail이 있으면 단독 고시로 만든다. 목록의 잘린 제목은 상세의 전체 제목으로 바꾼다.
    """
    ad = OFFLINE_ADAPTERS[gu]()
    items: list[Notice] = []
    details: list[tuple[str, str, str]] = []  # (id, 본문, 원본 HTML)
    for f in files:
        f = Path(f)
        page = f.read_text(encoding="utf-8", errors="replace")
        kind = ad.page_kind(page)
        if kind == "shell" and hasattr(ad, "shell_target"):
            target = ad.shell_target(page, f.parent)
            if target is None:
                print(f"  {f.name}: 껍데기 화면인데 같이 저장된 iframe 파일이 없어 건너뜀")
                continue
            f, page = target, target.read_text(encoding="utf-8", errors="replace")
            kind = ad.page_kind(page)
        if kind == "list":
            items += ad.parse_list(page)
        elif kind == "detail":
            did = ad.detail_id(page) if hasattr(ad, "detail_id") else ""
            details.append((did, ad.parse_detail(page), page))
        else:
            print(f"  {f.name}: 목록도 상세도 아닌 파일이라 건너뜀")
    seen, out = set(), []
    for n in items:
        if n.detail_id not in seen:
            seen.add(n.detail_id)
            out.append(n)
    for did, text, page in details:
        hit = next((n for n in out if did and n.detail_id == did), None) or next((n for n in out if n.number and n.number in text), None)
        if hit:
            hit.detail_text = text
            if hit.extra.get("제목잘림") and hasattr(ad, "notice_from_detail"):
                full = ad.notice_from_detail(page)
                if full:
                    hit.title, hit.extra["제목잘림"] = full.title, False
        elif hasattr(ad, "notice_from_detail") and (solo := ad.notice_from_detail(page)):
            out.append(solo)
        else:
            print("  상세 페이지를 목록의 어느 항목과도 잇지 못함 (목록 페이지도 함께 넣어 주세요)")
    return out


def main():
    from match_auctions import load_config
    ap = argparse.ArgumentParser(description="구청 고시로 zone_stage.csv의 사업 단계 최신화")
    ap.add_argument("--districts", help="쉼표로 구분한 구 (기본: DISTRICTS)")
    ap.add_argument("--pages", type=int, default=1, help="키워드별로 읽을 쪽 수 (기본 1, 처음에는 3 정도)")
    ap.add_argument("--keywords", default=",".join(KEYWORDS), help="제목 검색어 (쉼표 구분)")
    ap.add_argument("--from-json", nargs="*", help="브라우저로 저장한 게시판 묶음 JSON (네트워크 안 씀)")
    ap.add_argument("--from-html", nargs="*", help="브라우저로 저장한 목록·상세 HTML (영등포구 등 자동 수집을 안 하는 구). --gu와 함께")
    ap.add_argument("--gu", help="--from-html의 구 이름 (예: 영등포구)")
    ap.add_argument("--dry-run", action="store_true", help="zone_stage.csv에 쓰지 않음")
    args = ap.parse_args()
    cfg = load_config()
    csv_path = cfg["stage_file"]

    notices: list[Notice] = []
    failed = {}
    if args.from_html:
        if args.gu not in OFFLINE_ADAPTERS:
            ap.error(f"--gu는 {', '.join(OFFLINE_ADAPTERS)} 중 하나여야 합니다")
        notices += collect_from_saved(args.gu, [Path(p) for p in args.from_html])
        print(f"[{args.gu}] 저장된 파일에서 게시물 {len(notices)}건 읽음")
    elif args.from_json:
        for p in args.from_json:
            notices += collect_from_json(Path(p))
    else:
        districts = ([x.strip() for x in args.districts.split(",") if x.strip()] if args.districts
                     else cfg["districts"])
        keywords = [k.strip() for k in args.keywords.split(",") if k.strip()]
        targets = [g for g in districts if g in ADAPTERS]
        skipped = [g for g in districts if g not in ADAPTERS]
        if skipped:
            print(f"어댑터가 없어 건너뜀: {', '.join(skipped)} (robots.txt가 막았거나 아직 만들지 않음. 서울시 자료·수동 입력을 쓰고, 영등포구는 --gu 영등포구 --from-html 로 저장한 파일을 읽을 수 있음)")
        for i, gu in enumerate(targets):
            if i:
                time.sleep(random.uniform(6, 10))
            try:
                got = collect_online(gu, keywords, args.pages)
                print(f"[{gu}] 게시물 {len(got)}건 읽음")
                notices += got
            except Exception as e:  # noqa: BLE001 - 한 구가 깨져도 다른 구는 계속
                failed[gu] = str(e)
                print(f"[{gu}] 실패: {e}")

    stats = merge(notices, csv_path, dry_run=args.dry_run)
    print(f"{'(저장 안 함) ' if args.dry_run else ''}{csv_path}")
    for gu, st in stats.items():
        print(f"  {gu}: " + ", ".join(f"{k} {v}" for k, v in st.items()))
    for gu, e in failed.items():
        print(f"  {gu}: 실패 ({e})")
    return 1 if failed and not stats else 0


if __name__ == "__main__":
    sys.exit(main())
