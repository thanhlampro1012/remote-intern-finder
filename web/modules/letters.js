(function (global) {
  "use strict";

  // Khung thư để người dùng tự điền. Chỗ nào là kinh nghiệm của họ thì để trong ngoặc vuông,
  // không viết thay rằng họ đã biết công nghệ này hay đã làm dự án kia.

  const NOT_TECH = new Set(["Intern", "Junior", "Worldwide", "APAC", "Vietnam"]);

  function vnDate(iso) {
    const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? `${Number(m[3])}/${Number(m[2])}` : "";
  }
  function enDate(iso) {
    const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    return m ? `${months[Number(m[2]) - 1]} ${Number(m[3])}` : "";
  }

  function buildLetter(item, kind, lang, dates) {
    const d = dates || {};
    const role = item.title || (lang === "en" ? "[role]" : "[vị trí]");
    const company = item.company || (lang === "en" ? "[company]" : "[công ty]");
    const tech = (item.tags || []).filter((t) => !NOT_TECH.has(t)).slice(0, 4).join(", ");

    if (lang === "en") {
      if (kind === "followup") {
        const when = enDate(d.appliedAt) || "[date]";
        return [
          `Subject: Following up on my application, ${role}`, "",
          `Hello ${company} team,`, "",
          `I applied for the ${role} position on ${when} and wanted to check whether there is any news. I am still very interested.`, "",
          "If you need anything else from me, I am happy to send it.", "",
          "Best regards,", "[your name]", "[phone, email]",
        ].join("\n");
      }
      if (kind === "thanks") {
        return [
          `Subject: Thank you, ${role} interview`, "",
          "Hello [interviewer's name],", "",
          `Thank you for your time today. I enjoyed hearing about [one thing you talked about], and it made me more interested in the ${role} position.`, "",
          "I look forward to hearing from you.", "",
          "Best regards,", "[your name]",
        ].join("\n");
      }
      return [
        `Subject: Application for ${role}, [your name]`, "",
        `Hello ${company} team,`, "",
        `I would like to apply for the ${role} position. I am [year of study or current job] and I have worked on [one project, what you did, the result].`,
        tech ? `The listing mentions ${tech}. My experience with it: [write only what you have really used].` : "[One sentence on why this role fits you.]", "",
        "My work: [GitHub or portfolio link]",
        "My CV is attached.", "",
        "Best regards,", "[your name]", "[phone, email]",
      ].join("\n");
    }

    if (kind === "followup") {
      const when = vnDate(d.appliedAt) || "[ngày nộp]";
      return [
        `Tiêu đề: Hỏi thăm hồ sơ ${role}, [họ tên]`, "",
        `Chào anh/chị tuyển dụng ${company},`, "",
        `Em đã nộp hồ sơ vị trí ${role} ngày ${when}. Em viết thư này để hỏi hồ sơ của em đã được xem chưa ạ. Em vẫn rất mong được làm việc ở vị trí này.`, "",
        "Nếu anh/chị cần thêm giấy tờ hay bài làm nào, em xin gửi ngay.", "",
        "Em cảm ơn anh/chị,", "[họ tên]", "[số điện thoại, email]",
      ].join("\n");
    }
    if (kind === "thanks") {
      return [
        `Tiêu đề: Cảm ơn buổi phỏng vấn ${role}`, "",
        "Chào anh/chị [tên người phỏng vấn],", "",
        `Em cảm ơn anh/chị đã dành thời gian cho em hôm nay. Em nhớ nhất phần anh/chị kể về [một điều đã nói trong buổi phỏng vấn], và càng muốn làm vị trí ${role}.`, "",
        "Em mong sớm nhận được tin.", "",
        "[họ tên]",
      ].join("\n");
    }
    return [
      `Tiêu đề: Ứng tuyển ${role}, [họ tên]`, "",
      `Chào anh/chị tuyển dụng ${company},`, "",
      `Em là [họ tên], [năm mấy, trường nào hoặc đang làm gì]. Em xin ứng tuyển vị trí ${role}.`,
      "Việc em làm được gần đây nhất: [một dự án, phần em làm, kết quả].",
      tech ? `Tin tuyển có nhắc ${tech}. Phần này em đã: [chỉ ghi những gì mình thật sự từng dùng].` : "[Một câu vì sao vị trí này hợp với em.]", "",
      "Sản phẩm của em: [link GitHub hoặc portfolio]",
      "CV em gửi kèm thư này.", "",
      "Em cảm ơn anh/chị,", "[họ tên]", "[số điện thoại, email]",
    ].join("\n");
  }

  global.AppLetters = { buildLetter };
})(typeof window !== "undefined" ? window : globalThis);
