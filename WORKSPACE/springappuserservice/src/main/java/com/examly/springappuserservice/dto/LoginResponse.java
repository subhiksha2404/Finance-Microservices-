package com.examly.springappuserservice.dto;

public class LoginResponse {
    private String token;
    private String type;
    private String sessionId;
    private Object user;

    public LoginResponse(String token, String type, String sessionId, Object user) {
        this.token = token;
        this.type = type;
        this.sessionId = sessionId;
        this.user = user;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getSessionId() {
        return sessionId;
    }

    public void setSessionId(String sessionId) {
        this.sessionId = sessionId;
    }

    public Object getUser() {
        return user;
    }

    public void setUser(Object user) {
        this.user = user;
    }

}
