package designer;

public class Main {
    public static void main(String[] args) throws Exception {
        int port = args.length > 0 ? Integer.parseInt(args[0]) : 0;
        DesignerServer server = new DesignerServer();
        server.start(port);
        System.out.println("SWING_DESIGNER_PORT:" + server.getPort());
        System.out.flush();
        // Keep running
        Thread.currentThread().join();
    }
}
