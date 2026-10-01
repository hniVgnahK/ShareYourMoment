package com.fabulous.shareyourmoment_finalproject_be;

import com.aventstack.extentreports.ExtentReports;
import com.aventstack.extentreports.ExtentTest;
import com.aventstack.extentreports.MediaEntityBuilder;
import com.aventstack.extentreports.reporter.ExtentSparkReporter;
import org.junit.jupiter.api.*;
import org.openqa.selenium.By;
import org.openqa.selenium.OutputType;
import org.openqa.selenium.TakesScreenshot;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

import java.time.Duration;
import java.util.List;

@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
public class UiAutomationTest {

    private static WebDriver driver;
    private static WebDriverWait wait;
    private final String BASE_URL = "http://localhost:5173";

    // 1. Khai báo các biến cho ExtentReports
    private static ExtentReports extent;
    private static ExtentTest test;

    @BeforeAll
    public static void setUp() {
        // Cấu hình Xuất báo cáo HTML
        ExtentSparkReporter spark = new ExtentSparkReporter("target/AutomationReport.html");
        spark.config().setDocumentTitle("Báo cáo Kiểm thử Giao diện (UI Automation)");
        spark.config().setReportName("ShareYourMoment - Kết quả Kiểm thử");

        extent = new ExtentReports();
        extent.attachReporter(spark);
        extent.setSystemInfo("Hệ điều hành", System.getProperty("os.name"));
        extent.setSystemInfo("Trình duyệt", "Chrome");
        extent.setSystemInfo("Người thực thi", "QA Team");

        // Khởi tạo WebDriver
        ChromeOptions options = new ChromeOptions();
        options.addArguments("--remote-allow-origins=*");
        driver = new ChromeDriver(options);
        driver.manage().window().maximize();
        wait = new WebDriverWait(driver, Duration.ofSeconds(10));
    }

    @AfterAll
    public static void tearDown() {
        if (driver != null) {
            driver.quit();
        }
        // Đóng gói và xuất file báo cáo HTML
        extent.flush();
    }

    // Hàm tiện ích: Chụp màn hình và mã hóa thành chuỗi (Không cần lưu file ảnh rời rạc)
    private String captureScreenshotBase64() {
        return ((TakesScreenshot) driver).getScreenshotAs(OutputType.BASE64);
    }

    // ========================================================
    // LUỒNG 1: XÁC THỰC VÀ ĐIỀU HƯỚNG
    // ========================================================
    @Test
    @Order(1)
    @DisplayName("Luồng 1: Đăng nhập thành công với tài khoản hợp lệ")
    public void testLoginFlow() throws Exception {
        test = extent.createTest("Luồng 1: Đăng nhập thành công", "Kiểm tra chức năng đăng nhập và điều hướng về trang chủ.");

        try {
            driver.get(BASE_URL + "/login");
            test.info("Truy cập trang đăng nhập", MediaEntityBuilder.createScreenCaptureFromBase64String(captureScreenshotBase64()).build());

            WebElement emailInput = wait.until(ExpectedConditions.visibilityOfElementLocated(By.cssSelector("[data-testid='login-email']")));
            emailInput.sendKeys("fabulousdev@gmail.com");

            WebElement passwordInput = driver.findElement(By.cssSelector("[data-testid='login-password']"));
            passwordInput.sendKeys("123456");

            test.info("Điền thông tin đăng nhập", MediaEntityBuilder.createScreenCaptureFromBase64String(captureScreenshotBase64()).build());

            WebElement loginBtn = driver.findElement(By.cssSelector("[data-testid='login-btn']"));
            loginBtn.click();

            wait.until(ExpectedConditions.urlToBe(BASE_URL + "/"));
            Assertions.assertEquals(BASE_URL + "/", driver.getCurrentUrl(), "URL sau khi đăng nhập không đúng");

            test.pass("Đăng nhập thành công và chuyển hướng về Trang chủ", MediaEntityBuilder.createScreenCaptureFromBase64String(captureScreenshotBase64()).build());
        } catch (Exception e) {
            test.fail("Test thất bại: " + e.getMessage(), MediaEntityBuilder.createScreenCaptureFromBase64String(captureScreenshotBase64()).build());
            throw e;
        }
    }

    // ========================================================
    // LUỒNG 2: TƯƠNG TÁC QUẢN LÝ GHIM
    // ========================================================
    @Test
    @Order(2)
    @DisplayName("Luồng 2: Xem chi tiết ghim, thả Upvote và Bình luận")
    public void testPinInteractionFlow() throws Exception {
        test = extent.createTest("Luồng 2: Tương tác quản lý Ghim", "Kiểm tra chức năng xem chi tiết ảnh, thả tim và bình luận.");

        try {
            driver.get(BASE_URL + "/");

            List<WebElement> pins = wait.until(ExpectedConditions.visibilityOfAllElementsLocatedBy(By.cssSelector("[data-testid='pin-card-item']")));
            Assertions.assertFalse(pins.isEmpty(), "Không tìm thấy ghim nào trên trang chủ");

            test.info("Hiển thị danh sách ảnh trên Trang chủ", MediaEntityBuilder.createScreenCaptureFromBase64String(captureScreenshotBase64()).build());

            pins.get(0).click();

            wait.until(ExpectedConditions.urlContains("/pin/"));
            Thread.sleep(1000); // Chờ ảnh load
            test.info("Chuyển sang trang Chi tiết ảnh", MediaEntityBuilder.createScreenCaptureFromBase64String(captureScreenshotBase64()).build());

            WebElement upvoteBtn = wait.until(ExpectedConditions.elementToBeClickable(By.cssSelector("[data-testid='btn-upvote']")));
            upvoteBtn.click();

            WebElement commentInput = wait.until(ExpectedConditions.visibilityOfElementLocated(By.cssSelector("[data-testid='input-comment']")));
            commentInput.sendKeys("Bức ảnh này rất đẹp! (Test by Selenium)");
            test.info("Điền nội dung bình luận", MediaEntityBuilder.createScreenCaptureFromBase64String(captureScreenshotBase64()).build());

            WebElement submitCommentBtn = wait.until(ExpectedConditions.elementToBeClickable(By.cssSelector("[data-testid='btn-submit-comment']")));
            submitCommentBtn.click();

            Thread.sleep(1500); // Chờ UI cập nhật bình luận mới

            test.pass("Đã thả Upvote và gửi bình luận thành công", MediaEntityBuilder.createScreenCaptureFromBase64String(captureScreenshotBase64()).build());
        } catch (Exception e) {
            test.fail("Test thất bại: " + e.getMessage(), MediaEntityBuilder.createScreenCaptureFromBase64String(captureScreenshotBase64()).build());
            throw e;
        }
    }

    // ========================================================
    // LUỒNG 3: TƯƠNG TÁC QUẢN LÝ HỒ SƠ
    // ========================================================
    @Test
    @Order(3)
    @DisplayName("Luồng 3: Truy cập Profile và Mở Modal Chỉnh sửa")
    public void testProfileInteractionFlow() throws Exception {
        test = extent.createTest("Luồng 3: Tương tác Quản lý Hồ sơ", "Kiểm tra chức năng truy cập Profile và mở form chỉnh sửa.");

        try {
            driver.get(BASE_URL + "/profile");
            Thread.sleep(1000); // Chờ load data
            test.info("Truy cập trang Hồ sơ cá nhân", MediaEntityBuilder.createScreenCaptureFromBase64String(captureScreenshotBase64()).build());

            WebElement editProfileBtn = wait.until(ExpectedConditions.elementToBeClickable(By.cssSelector("[data-testid='btn-edit-profile']")));
            editProfileBtn.click();

            WebElement modalTitle = wait.until(ExpectedConditions.visibilityOfElementLocated(By.xpath("//h3[contains(text(), 'Chỉnh sửa hồ sơ')]")));
            Assertions.assertTrue(modalTitle.isDisplayed(), "Modal Chỉnh sửa hồ sơ không hiển thị");

            Thread.sleep(1000); // Chờ modal mở hẳn ra
            test.pass("Đã mở thành công Modal Chỉnh sửa hồ sơ", MediaEntityBuilder.createScreenCaptureFromBase64String(captureScreenshotBase64()).build());
        } catch (Exception e) {
            test.fail("Test thất bại: " + e.getMessage(), MediaEntityBuilder.createScreenCaptureFromBase64String(captureScreenshotBase64()).build());
            throw e;
        }
    }
}